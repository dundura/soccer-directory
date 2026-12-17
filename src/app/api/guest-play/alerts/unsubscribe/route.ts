import { NextResponse } from "next/server";
import { unsubscribeAlert } from "@/lib/mgp-alerts";

// Link in every alert email.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ok = await unsubscribeAlert(url.searchParams.get("token") || "");
  return NextResponse.redirect(new URL(`/guest-play?alerts=${ok ? "unsubscribed" : "invalid"}#alerts`, url), 303);
}
