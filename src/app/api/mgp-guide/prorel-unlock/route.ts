import { NextResponse } from "next/server";
import { confirmGuideLead } from "@/lib/mgp-guide/store";
import {
  PROREL_ACCESS_COOKIE, PROREL_COOKIE_MAX_AGE, PROREL_READ_PATH, PROREL_SIGNUP_PATH, isProRelFile, prorelCookieValue,
  prorelEmailMatches, readProrelAccessToken,
} from "@/lib/mgp-guide/prorel/access";

export const dynamic = "force-dynamic";

// "Enter your email to open." (the pro/rel read page, opened from an email link on a device without the unlock cookie).
// The book opens only when the typed address matches the one the link was sent to: that confirms the lead
// (mgp_guide_leads.confirmed_at) and sets the httpOnly unlock cookie for a year. Anything else goes to the sign-up form.
export async function POST(req: Request) {
  const url = new URL(req.url);
  const form = await req.formData().catch(() => null);
  const k = String(form?.get("k") ?? "");
  const email = String(form?.get("email") ?? "").slice(0, 200);
  const f = String(form?.get("f") ?? "");
  const tok = readProrelAccessToken(k);
  if (!tok || !prorelEmailMatches(tok, email)) {
    return NextResponse.redirect(new URL(`${PROREL_SIGNUP_PATH}#get-the-ebook`, url.origin), 303);
  }
  await confirmGuideLead(tok.leadId).catch((e) => console.error("[mgp-guide] prorel confirm failed:", (e as Error).message));
  const to = isProRelFile(f) ? `/api/mgp-guide/file/${f}` : PROREL_READ_PATH;
  const res = NextResponse.redirect(new URL(to, url.origin), 303);
  res.cookies.set(PROREL_ACCESS_COOKIE, prorelCookieValue(tok.leadId), {
    path: "/", maxAge: PROREL_COOKIE_MAX_AGE, httpOnly: true, sameSite: "lax", secure: url.protocol === "https:",
  });
  return res;
}
