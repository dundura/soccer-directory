// Who may open the pro/rel ebook (read-online page + the 3 PDFs). Server only. Neil 2026-12-25: opening it needs a name,
// an email and a confirmation, and a link forwarded to someone who hasn't given their email must not open it.
// 1. Every guide email links with a signed access token (?k=, kind "p": lead id + a keyed hash of the address the email
//    went to; the address itself is never in the URL). Made at send time, so emails 2-5 for earlier sign-ups get it too.
// 2. On a device without the unlock cookie, the link asks "Enter your email to open." The book opens only when the
//    hash of what they type matches the token (/api/mgp-guide/prorel-unlock): that counts as the confirmation
//    (mgp_guide_leads.confirmed_at) and sets the httpOnly unlock cookie (kind "q", 1 year), so the device opens straight
//    away next time. A wrong email goes to the sign-up form.
// 3. No cookie and no valid token: the read page shows "Get the free ebook." and the PDF route sends them to sign up.
import { createHmac, timingSafeEqual } from "crypto";
import { secret, signToken, verifyToken } from "@/lib/best-fit/token";

export const PROREL_ACCESS_COOKIE = "mgp_prorel_access";
export const PROREL_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const SITE = "https://myguestplayers.com";
export const PROREL_SIGNUP_PATH = "/promotion-and-relegation";
export const PROREL_READ_PATH = "/promotion-and-relegation/read";

/** The gated files, kept out of public/ (private/prorel/, stable names: a new version replaces the files). */
export const PROREL_FILES = {
  guide: { file: "prorel-guide.pdf", name: "Moving-Up-Moving-Down.pdf" },
  summary: { file: "prorel-summary.pdf", name: "Moving-Up-Moving-Down-Summary.pdf" },
  faq: { file: "prorel-faq.pdf", name: "Moving-Up-Moving-Down-FAQ.pdf" },
} as const;
export type ProRelFile = keyof typeof PROREL_FILES;
export const isProRelFile = (f: unknown): f is ProRelFile => typeof f === "string" && Object.prototype.hasOwnProperty.call(PROREL_FILES, f);

const norm = (email: string) => String(email ?? "").trim().toLowerCase();
/** Keyed hash of the address (HMAC with the server secret): can't be reversed or guessed without the secret. */
export const prorelEmailHash = (email: string) =>
  createHmac("sha256", secret()).update(`prorel-email:${norm(email)}`).digest("base64url").slice(0, 22);

export const prorelAccessToken = (leadId: string, email: string) => signToken("p", `${leadId}|${prorelEmailHash(email)}`);

/** { leadId, hash } for a good access token, else null. */
export function readProrelAccessToken(k: string | null | undefined): { leadId: string; hash: string } | null {
  const v = verifyToken("p", k);
  if (!v || v === "expired") return null;
  const i = v.indexOf("|");
  if (i < 1 || i === v.length - 1) return null;
  return { leadId: v.slice(0, i), hash: v.slice(i + 1) };
}

/** True when the typed address is the one the token was issued for. */
export function prorelEmailMatches(tok: { hash: string }, email: string): boolean {
  if (!norm(email)) return false;
  const a = Buffer.from(prorelEmailHash(email)); const b = Buffer.from(tok.hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const prorelCookieValue = (leadId: string) => signToken("q", leadId);
export function prorelCookieOk(v: string | null | undefined): boolean {
  const id = verifyToken("q", v);
  return !!id && id !== "expired";
}

/** Server pages: does this device have the unlock cookie? */
export async function prorelUnlocked(): Promise<boolean> {
  const { cookies } = await import("next/headers");
  return prorelCookieOk((await cookies()).get(PROREL_ACCESS_COOKIE)?.value);
}

/** The links an email carries for one subscriber. */
export function prorelLinks(token: string) {
  const k = encodeURIComponent(token);
  return {
    read: `${SITE}${PROREL_READ_PATH}?k=${k}`,
    file: (f: ProRelFile) => `${SITE}/api/mgp-guide/file/${f}?k=${k}`,
  };
}
