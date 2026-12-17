import { NextResponse } from "next/server";
import { confirmAlertSubscription } from "@/lib/mgp-alerts";

// Link from the confirmation email (double opt-in).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ok = await confirmAlertSubscription(url.searchParams.get("token") || "");
  return NextResponse.redirect(new URL(`/guest-play?alerts=${ok ? "confirmed" : "invalid"}#alerts`, url), 303);
}
