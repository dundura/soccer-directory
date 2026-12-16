// Validation for user-supplied links (original post, highlight video, photos).
// Only absolute http(s) URLs are accepted, so a listing can never carry a
// javascript:, data: or relative link into an href.

const MAX_URL_LENGTH = 2048;

export type UrlCheck = { ok: true; value: string | null } | { ok: false };

/** Empty input is fine (value null); anything else must be an absolute http(s) URL. */
export function checkOptionalHttpUrl(input: unknown): UrlCheck {
  if (input === undefined || input === null) return { ok: true, value: null };
  if (typeof input !== "string") return { ok: false };
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.length > MAX_URL_LENGTH) return { ok: false };
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false };
  if (!url.hostname || !url.hostname.includes(".")) return { ok: false };
  return { ok: true, value: url.toString() };
}

/** For rendering: returns the URL only if it is a safe http(s) link, otherwise null. */
export function safeHttpUrl(input: unknown): string | null {
  const r = checkOptionalHttpUrl(input);
  return r.ok ? r.value : null;
}

/** A listing's own image URL, ignoring empty values and the old site-wide default sidebar image. */
export function listingImage(input: unknown): string | null {
  const url = safeHttpUrl(input);
  return url && !url.includes("idf.webp") ? url : null;
}
