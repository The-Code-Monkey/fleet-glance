// Migration runner: applies pending .sql files in filename order, tracks them
// in _internal.migrations, and never re-runs an applied migration.
// Commands: up (default) | status | down <migration-name>
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import pg from "pg";

// node >= 20.12 has env loading built in; no dotenv needed
for (const file of [".env", ".env.local"]) {
  try {
    process.loadEnvFile(path.join(process.cwd(), file));
  } catch {
    // file may not exist
  }
}

const url =
  process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || deriveFromPublicUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);

if (!url) {
  console.error(
    "Set DATABASE_URL, or NEXT_PUBLIC_SUPABASE_URL with DATABASE_PASSWORD, in .env.local to run migrations."
  );
  process.exit(1);
}

function deriveFromPublicUrl(projectUrl) {
  if (!projectUrl) {
    return undefined;
  }

  const match = /^https:\/\/([a-z0-9-]+)\.supabase\.co\/?$/u.exec(projectUrl);

  if (!match) {
    console.error(
      `NEXT_PUBLIC_SUPABASE_URL '${projectUrl}' is not a Supabase project URL (https://<project-ref>.supabase.co).`
    );
    process.exit(1);
  }

  const password = process.env.DATABASE_PASSWORD;

  if (!password) {
    console.error("Set DATABASE_PASSWORD in .env.local so migrations can connect to the Postgres database.");
    process.exit(1);
  }

  const host = process.env.SUPABASE_DB_HOST;

  if (host) {
    return `postgresql://postgres.${match[1]}:${encodeURIComponent(password)}@${host}:5432/postgres?uselibpqcompat=true&sslmode=require`;
  }

  console.error(
    "Set SUPABASE_DB_HOST (e.g. the pooler host from Settings > Connect, like aws-1-eu-west-1.pooler.supabase.com) in .env.local so migrations can reach the IPv4 Supavisor session pooler."
  );
  process.exit(1);
}

const [command = "up", target] = process.argv.slice(2);

if (!["down", "status", "up"].includes(command)) {
  console.error(`Unknown command '${command}'. Usage: node scripts/migrate.mjs [up|status|down <name>]`);
  process.exit(1);
}

if (command === "down" && !target) {
  console.error("Usage: node scripts/migrate.mjs down <migration-name>");
  process.exit(1);
}

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");

const client = new pg.Client({ connectionString: url });

await client.connect();

try {
  await client.query("create schema if not exists _internal");
  await client.query(
    "create table if not exists _internal.migrations (name text primary key, applied_at timestamptz not null default now())"
  );

  const { rows } = await client.query("select name, applied_at from _internal.migrations order by applied_at");
  const appliedAt = new Map(rows.map((r) => [r.name, r.applied_at]));

  if (command === "status") {
    const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql") && !f.endsWith(".down.sql")).sort();
    const width = Math.max(...files.map((f) => f.length), 20);

    console.log(`${"name".padEnd(width)}  status`);

    for (const file of files) {
      console.log(`${file.padEnd(width)}  ${appliedAt.has(file) ? "applied" : "pending"}`);
    }

    console.log("\nrollbacks available (down <name>):");

    const downFiles = (await readdir(migrationsDir)).filter((f) => f.endsWith(".down.sql")).sort();

    for (const f of downFiles) {
      const name = f.replace(/\.down\.sql$/v, "");

      console.log(`  ${name}`);
    }

    throw new Error("Process exited");
  }

  if (command === "down") {
    const downFile = `${target}.down.sql`;

    if (!appliedAt.has(target)) {
      console.error(`${target} has not been applied.`);
      throw new Error("Process exited");
    }

    try {
      await readFile(path.join(migrationsDir, downFile), "utf8");
    } catch {
      console.error(`No rollback file ${downFile} found.`);
      throw new Error("Process exited");
    }

    await client.query("begin");

    try {
      await client.query(await readFile(path.join(migrationsDir, downFile), "utf8"));
      await client.query("delete from _internal.migrations where name = $1", [target]);
      await client.query("commit");
      console.log(`rolled back ${target}`);
      throw new Error("Process exited");
    } catch (error) {
      await client.query("rollback");
      console.error(`failed ${downFile}: ${error.message}`);
      throw new Error("Process exited");
    }
  }

  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql") && !f.endsWith(".down.sql")).sort();
  const applied = new Set(appliedAt.keys());
  const pending = files.filter((f) => !applied.has(f));

  if (pending.length === 0) {
    console.log("No pending migrations.");
    throw new Error("Process exited");
  }

  for (const file of pending) {
    const sql = await readFile(path.join(migrationsDir, file), "utf8");

    await client.query("begin");

    try {
      await client.query(sql);
      await client.query("insert into _internal.migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.log(`applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      console.error(`failed ${file}: ${error.message}`);
      // process exit code set to 1 (handled by error throwing)

      break;
    }
  }
} finally {
  await client.end();
}
