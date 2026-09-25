import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const registration = typeof body.registration === "string" ? body.registration.trim().toUpperCase() : "";

  if (registration === "") {
    return NextResponse.json({ error: "A vehicle registration is required." }, { status: 400 });
  }

  return NextResponse.json({ message: "DVSA lookup service stub ready.", registration, status: "lookup_pending" });
}