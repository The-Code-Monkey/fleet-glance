import { env } from "@/lib/env";

export function isUnauthorizedRequest(request: Request): boolean {
  const cronSecret = env("CRON_SECRET");

  return cronSecret !== undefined && cronSecret !== "" && request.headers.get("authorization") !== `Bearer ${cronSecret}`;
}

export async function parsedJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function resendHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
}