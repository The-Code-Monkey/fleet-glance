import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await (async () => {
    try {
      return (await request.json()) as Record<string, unknown>;
    } catch {
      return {};
    }
  })();

  const registration = typeof body.registration === "string" ? body.registration.trim().toUpperCase() : "";

  if (registration === "") {
    return NextResponse.json({ error: "A vehicle registration is required." }, { status: 400 });
  }

  return NextResponse.json({ message: "DVSA lookup service stub ready.", registration, status: "lookup_pending" });
}