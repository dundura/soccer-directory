// Club search sign-up wall, server side (Neil 2026-12-25: "they need to confirm email before they can see them all" /
// "then it needs to remember them"). Server only.
// 1. The wall's sign-up (/api/mgp-guide with wall: true) enrolls the Find Your Club guide as usual (email 1, the PDF, goes
//    at sign-up; a repeat sign-up is not enrolled again) and sends a "Confirm my email" email with a signed 7-day link
//    (token kind "w": lead id + the page to come back to) on the host they signed up on.
// 2. /api/mgp-guide/confirm marks the lead confirmed (mgp_guide_leads.confirmed_at) and sets the unlock cookie
//    (CLUB_CONFIRMED_COOKIE, a signed "k" token, 1 year), then sends them back to that page, fully unlocked.
// 3. Pages unlock only with that signed cookie or a signed-in session (clubWallUnlocked). The older unlock paths (the
//    mgp_clubs_unlocked cookie, a localStorage flag) no longer count.
import { signToken, verifyToken } from "@/lib/best-fit/token";
import { CLUB_CONFIRMED_COOKIE } from "@/lib/club-leagues";
import { addMailingAddress } from "@/lib/mailing-address";

export const CONFIRM_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** A safe same-site path to come back to ("/clubs?state=NC", "/top-soccer-clubs#north-carolina"); else "/clubs". */
export function cleanReturnPath(v: unknown): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s || s.length > 300 || !s.startsWith("/") || s.startsWith("//") || s.startsWith("/\\")) return "/clubs";
  if (!/^\/[\w\-./?=&%#+,~:]*$/.test(s) || /^\/api\//.test(s)) return "/clubs";
  return s;
}

/** The host to put in the confirm link: the one they signed up on, when it is ours; else myguestplayers.com. */
export function confirmOrigin(host: string | null | undefined): string {
  const h = String(host ?? "").toLowerCase().trim();
  if (/^(www\.)?myguestplayers\.com$/.test(h)) return `https://${h}`;
  if (/^[a-z0-9-]+\.vercel\.app$/.test(h)) return `https://${h}`;
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h)) return `http://${h}`;
  return "https://myguestplayers.com";
}

export function wallConfirmUrl(origin: string, leadId: string, returnPath: string): string {
  return `${origin}/api/mgp-guide/confirm?t=${encodeURIComponent(signToken("w", `${leadId}|${cleanReturnPath(returnPath)}`))}`;
}

/** { leadId, returnPath }, "expired", or null for a bad link. */
export function readWallConfirmToken(t: string | null | undefined): { leadId: string; returnPath: string } | "expired" | null {
  const v = verifyToken("w", t);
  if (!v) return null;
  if (v === "expired") return "expired";
  const i = v.indexOf("|");
  if (i < 1) return null;
  return { leadId: v.slice(0, i), returnPath: cleanReturnPath(v.slice(i + 1)) };
}

/** The unlock cookie's value: proof the lead confirmed. */
export const confirmedCookieValue = (leadId: string) => signToken("k", leadId);
export function confirmedCookieOk(v: string | undefined | null): boolean {
  const id = verifyToken("k", v);
  return !!id && id !== "expired";
}

/** Server pages: unlocked with the confirmed cookie or a signed-in session. */
export async function clubWallUnlocked(): Promise<boolean> {
  // Loaded here so the rest of this file stays plain (the unit tests import it without Next.js).
  const [{ cookies }, { auth }] = await Promise.all([import("next/headers"), import("@/lib/auth")]);
  const jar = await cookies();
  if (confirmedCookieOk(jar.get(CLUB_CONFIRMED_COOKIE)?.value)) return true;
  const session = await auth().catch(() => null);
  return !!session?.user;
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The "Confirm my email" email: headline first (no logo), short text, red pill button (#DC373E, Neil 2026-12-25: every email CTA is red), MyGuestPlayers footer with the
 *  mailing address. Transactional (asked for just now), so no unsubscribe link. */
export function wallConfirmEmail(v: { first: string | null | undefined; url: string }): { subject: string; html: string } {
  const first = (v.first || "").trim().split(/\s+/)[0] || "there";
  const P = "font:17px/26px Arial,sans-serif;color:#0f3154;margin:0 0 15px;";
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Confirm your email</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#f2f6fa}@media(max-width:500px){.pad{padding:19px!important}.heading{font-size:26px!important;line-height:31px!important}.action{display:block!important;padding:18px 10px!important}}</style><body><div style="display:none;max-height:0;overflow:hidden">One tap and every club is yours to see.</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f2f6fa"><tr><td align="center" style="padding:24px 10px"><table role="presentation" cellspacing="0" cellpadding="0" width="100%" bgcolor="white" style="max-width:600px;border-radius:16px;overflow:hidden"><tr><td class="pad" style="padding:32px 32px 25px;text-align:left"><h1 class="heading" style="margin:0 0 16px;font:900 30px/36px Inter,Arial,sans-serif;color:#0f3154;letter-spacing:-1px;text-align:center">Confirm your email to see every club.</h1><p style="${P}">Hi ${esc(first)},</p><p style="${P}">Tap the button to see every club, team, tournament and camp on MyGuestPlayers, with the rankings. You only need to do this once on each device.</p><div align="center" style="padding-top:5px"><a href="${esc(v.url)}" class="action" style="display:inline-block;text-align:center;font:bold 20px/24px Arial;border-radius:36px;color:#fff;background:#dc373e;text-decoration:none;padding:18px 36px">Confirm my email</a></div><div style="padding-top:22px"><p style="font:14px/21px Arial,sans-serif;color:#506880;margin:0">The link works for 90 days. If you didn't ask for this, you can ignore this email.</p></div></td></tr><tr><td align="center" style="padding:0 10px 22px;font:13px/19px Inter,Arial,sans-serif;color:#506880"><a href="https://myguestplayers.com" style="color:#506880;text-decoration:none">MyGuestPlayers · myguestplayers.com</a></td></tr></table></td></tr></table></body></html>`;
  return { subject: "Confirm your email to see every club", html: addMailingAddress(html, "mgp", { fallback: true }) };
}
