import { NextResponse } from "next/server";
import { CLUB_CONFIRMED_COOKIE } from "@/lib/club-leagues";
import { confirmGuideLead } from "@/lib/mgp-guide/store";
import { CONFIRM_COOKIE_MAX_AGE, confirmedCookieValue, readWallConfirmToken } from "@/lib/mgp-guide/club/wall";

// "Confirm my email" link from the club search sign-up wall email (src/lib/mgp-guide/club/wall.ts): marks the lead
// confirmed, sets the unlock cookie for a year on this host and goes back to the page they signed up on.
const page = (msg: string, status: number) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>MyGuestPlayers</title><body style="font:17px/1.5 Arial,sans-serif;color:#0f3154;background:#f6f9fc;display:grid;place-items:center;min-height:90vh;margin:0;padding:20px"><div style="max-width:480px;background:#fff;border-radius:14px;padding:28px;text-align:center"><p>${msg}</p><p><a href="/clubs" style="color:#dc373e;font-weight:bold">Back to club search</a></p></div>`, { status, headers: { "content-type": "text/html; charset=utf-8" } });

export async function GET(req: Request) {
  const url = new URL(req.url);
  const tok = readWallConfirmToken(url.searchParams.get("t"));
  if (tok === "expired") return page("That link has expired. Tap Sign up free on club search to get a new one.", 410);
  if (!tok) return page("That link didn't work. Tap Sign up free on club search to get a new one.", 400);
  const found = await confirmGuideLead(tok.leadId).catch((e) => { console.error("[mgp-guide] confirm failed", e); return null; });
  if (found === null) return page("Something went wrong. Please try the link again.", 500);
  if (!found) return page("That link didn't work. Tap Sign up free on club search to get a new one.", 400);
  const res = NextResponse.redirect(new URL(tok.returnPath, url.origin), 303);
  // Readable by the page (not httpOnly) so the in-browser searches unlock too; the server checks its signature.
  res.cookies.set(CLUB_CONFIRMED_COOKIE, confirmedCookieValue(tok.leadId), { path: "/", maxAge: CONFIRM_COOKIE_MAX_AGE, sameSite: "lax", secure: url.protocol === "https:" });
  return res;
}
