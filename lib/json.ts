export async function parseJsonRecord(request: Request): Promise<Record<string, unknown>> {
  try {
    const value: unknown = await request.json();

    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}