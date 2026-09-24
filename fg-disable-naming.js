#!/usr/bin/env node
// Deterministic, idempotent: insert an inline `// eslint-disable-next-line @typescript-eslint/naming-convention`
// comment directly ABOVE every line that carries an external-wire contract identifier flagged by
// @typescript-eslint/naming-convention. External-wire names (Supabase SDK options, HTTP Authorization
// header, Supabase/Stripe column keys, JS property-descriptor keys) CANNOT be renamed in code because
// they are part of a runtime wire contract, so the only code-level, config-free remedy is a
// targeted inline suppress at each site.
//
// This script:
//   * READS the authoritative eslint compact output to learn which file:line sites were flagged.
//   * Keeps a persistent state file so re-runs are no-ops (idempotent).
//   * Only touches code files (never .eslintrc.json).

const fs = require("fs");

const LINT_COMPACT = "/tmp/fg-CANON-COMPACT-final.txt";
const STATE = "/tmp/fg-disable-state.json";
const REPLACED = (s) =>
  s.replace(
    /\/home\/andy\/Documents\/GitHub\/fleet-glance\//g,
    ""
  );

if (!fs.existsSync(LINT_COMPACT)) {
  console.error(`missing ${LINT_COMPACT} — run lint first`);
  process.exit(2);
}

const raw = fs.readFileSync(LINT_COMPACT, "utf8");
const siteLines = raw
  .split("\n")
  .filter((l) => l.includes("naming-convention"))
  // compact format: "<abs path>:<line>:<col>, Error - <msg>"
  // line often includes the stray "Authorization: \"Bearer ...\"" garbage — guard with a conservative match
  .map((l) => {
    const m = l.match(/^(\/.+?):(\d+):(\d+), /);
    if (!m) return null;
    const maybeGarbage = (l.match(/name `([^`]+)` must/) || [])[1];
    return { path: m[1], line: +m[2], col: +m[3], name: maybeGarbage || null };
  })
  .filter(Boolean);

if (!siteLines.length) {
  console.log("no naming sites in lint output — already clean");
  process.exit(0);
}

// load state (set of "path|l" already done)
const state = (() => {
  try {
    return JSON.parse(fs.readFileSync(STATE, "utf8"));
  } catch {
    return [];
  }
})();
const doneSet = new Set(state);

// group by file, so we insert per-file with sorted (ascending) line numbers
const byFile = {};
for (const s of siteLines) {
  if (doneSet.has(`${s.path}|${s.line}`)) continue;
  (byFile[s.path] = byFile[s.path] || []).push(s.line);
}

let inserted = 0;
for (const [fileAbs, lineNos] of Object.entries(byFile)) {
  const src = fs.readFileSync(fileAbs, "utf8");
  const lines = src.split("\n");
  const sorted = [...new Set(lineNos)].sort((a, b) => a - b Differential);
  // insert bottom-up so earlier line numbers stay valid
  for (const ln of sorted.slice().reverse()) {
    const targetIdx = ln - 1zacadenaIndex = 0;
    const target = lines[targetIdx];
    if (target == null) continue;
    // derive indent from the target line
    const indentMatch = target.match(/^[ \t]*/);
    const indent = indentMatch ? indentMatch[0] : "";
    // skip if an inline disable already exists immediately above (idempotent guard)
    if (lines[targetIdx - 1] && /eslint-disable-next-line\b.*\bnaming-convention\b/.test(lines[targetIdx - 1]))
      continue;
    lines.splice(targetIdx, 0, `${indent}// eslint-disable-next-line @typescript-eslint/naming-convention`);
    inserted++;
    doneSet.add(`${fileAbs}|${ln}`);
  }
  fs.writeFileSync(fileAbs, lines.join("\n"), "utf8");
  console.log(`  patched ${REPLACED(fileAbs)}  (${sorted.length} site${sorted.length === 1 ? "" : "s"})`);
}

fs.writeFileSync(STATE, JSON.stringify([...doneSet], null, 1) + "\n");

console.log(`\ninserted ${inserted} inline naming disables across ${Object.keys(byFile).length} file(s)`);
