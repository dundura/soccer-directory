// The visitor's US state from Vercel's IP geolocation, so MyGuestPlayers Browse can list guest play
// in their state first (Neil 2026-12-19). Returns { state: "Virginia" } or { state: "" }. Nothing stored.
import { NextResponse } from "next/server";
import { US_STATE_CODES } from "@/lib/guest-community";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  const country = req.headers.get("x-vercel-ip-country") || "";
  const code = (req.headers.get("x-vercel-ip-country-region") || "").toUpperCase();
  const state = country === "US" ? Object.keys(US_STATE_CODES).find((n) => US_STATE_CODES[n] === code) || "" : "";
  return NextResponse.json({ state }, { headers: { "Cache-Control": "private, no-store" } });
}
