// Signed, expiring links for the best-fit emails (server only). token = base64url(payload).hmac
// Kinds: "c" confirm (7 days), "r" resend handle for the check-inbox screen (1 day), "u" unsubscribe (no expiry),
// "v" view the saved list from the list email (no expiry), "s" unsubscribe from the SNM/MGP follow-up series
// (snm_mgp_followups row id, no expiry), "g" unsubscribe from the MyGuestPlayers guide emails (mgp_guide_leads row id, no expiry),
// "x" unsubscribe from the club cold outreach emails (the lower-cased address, no expiry), "w" confirm-your-email link
// for the MyGuestPlayers club search sign-up wall (lead id + return path, 7 days), "k" the club search unlock cookie set
// after that confirmation (lead id, no expiry; the cookie itself lasts a year), "p" the pro/rel ebook access link in
// the guide emails (lead id + a keyed hash of the address, no expiry; src/lib/mgp-guide/prorel/access.ts), "q" the pro/rel
// ebook unlock cookie set once the right email is entered (lead id, no expiry; the cookie lasts a year).
import { createHmac, timingSafeEqual } from "crypto";

type Kind = "c" | "r" | "u" | "v" | "s" | "g" | "x" | "w" | "k" | "p" | "q";
const TTL: Record<Kind, number> = { c: 7 * 86400, r: 86400, u: 0, v: 0, s: 0, g: 0, x: 0, w: 90 * 86400, k: 0, p: 0, q: 0 };

export function secret(): string {
  const s = process.env.BEST_FIT_SECRET || process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("best-fit: no signing secret (BEST_FIT_SECRET / AUTH_SECRET)");
  return s;
}
const b64 = (s: string) => Buffer.from(s).toString("base64url");
const mac = (body: string) => createHmac("sha256", secret()).update(`best-fit:${body}`).digest("base64url");

export function signToken(kind: Kind, id: string): string {
  const exp = TTL[kind] ? Math.floor(Date.now() / 1000) + TTL[kind] : 0;
  const body = b64(JSON.stringify({ k: kind, id, exp }));
  return `${body}.${mac(body)}`;
}

/** The request id, "expired", or null for a bad/forged token. */
export function verifyToken(kind: Kind, token: string | undefined | null): string | "expired" | null {
  if (!token || typeof token !== "string" || token.length > 400) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const want = Buffer.from(mac(body)); const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as { k: string; id: string; exp: number };
    if (p.k !== kind || typeof p.id !== "string") return null;
    if (p.exp && p.exp < Date.now() / 1000) return "expired";
    return p.id;
  } catch {
    return null;
  }
}
