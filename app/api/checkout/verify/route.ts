import { NextResponse } from "next/server";
import { readonlyURL } from "readonly-types";
import { Stripe } from "stripe";

import { env } from "@/lib/env";

export async function GET(request: Request) {
  const sessionId = readonlyURL(request.url)?.searchParams.get("session_id");
  const secretKey = env("STRIPE_SECRET_KEY");

  if (
    sessionId === undefined ||
    sessionId === null ||
    sessionId === "" ||
    secretKey === undefined ||
    secretKey === ""
  ) {
    return NextResponse.json({ isPaid: false }, { status: 400 });
  }

  try {
    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    return NextResponse.json({
      email: session.customer_details?.email ?? session.customer_email ?? null,
      isPaid: session.payment_status === "paid",
    });
  } catch {
    return NextResponse.json({ isPaid: false }, { status: 400 });
  }
}
