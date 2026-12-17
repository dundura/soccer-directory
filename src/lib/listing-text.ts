// Text rules for guest-play listings (team listings and community posts).
// Safe to import on client and server.

/** Change these two numbers to change the limits everywhere (forms, counters, APIs). */
export const LISTING_TITLE_MAX = 100;
export const LISTING_DESCRIPTION_MAX = 500;

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

/** Visible text of a description that may be HTML (rich-text editor) or plain text. */
export function plainText(value: string | null | undefined): string {
  if (!value) return "";
  if (!/<[a-z!/][\s\S]*>/i.test(value)) return value;
  return value
    .replace(/<(br|\/p|\/li|\/h[1-6]|\/div)[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

export function plainTextLength(value: string | null | undefined): number {
  return plainText(value).length;
}

/** Server-side check. Returns an error message, or null when within the limits. */
export function listingTextError(fields: { title?: unknown; description?: unknown }, labels = { title: "Title", description: "Description" }): string | null {
  if (typeof fields.title === "string" && fields.title.trim().length > LISTING_TITLE_MAX) {
    return `${labels.title} is too long: ${fields.title.trim().length} characters. The limit is ${LISTING_TITLE_MAX}.`;
  }
  if (typeof fields.description === "string") {
    const n = plainTextLength(fields.description);
    if (n > LISTING_DESCRIPTION_MAX) return `${labels.description} is too long: ${n} characters. The limit is ${LISTING_DESCRIPTION_MAX}.`;
  }
  return null;
}

/** Values people type into required fields when they have nothing to say. Hidden on display. */
const PLACEHOLDERS = new Set(["", "none", "n/a", "na", "-", "--", "—", "–", "null", "undefined", "tbd/none"]);

export function isPlaceholderValue(value: string | null | undefined): boolean {
  if (value == null) return true;
  return PLACEHOLDERS.has(String(value).trim().toLowerCase());
}

/** The value, or undefined when it is empty or a placeholder such as "None". */
export function displayValue(value: string | null | undefined): string | undefined {
  return isPlaceholderValue(value) ? undefined : String(value).trim();
}

/** Joins the real parts only: joinParts(["Winter Training Group", "None"], ": ") === "Winter Training Group". */
export function joinParts(parts: (string | null | undefined)[], sep: string): string {
  return parts.map(displayValue).filter((p): p is string => !!p).join(sep);
}

/** Listing header: the event name leads; the team/club name is the sub-line.
 *  No real event (empty / "None") or event equal to the name: title = name, no sub-line. */
export function listingHeadline(event: string | null | undefined, name: string | null | undefined): { title: string; subtitle: string } {
  const ev = displayValue(event);
  const n = displayValue(name) || String(name || "").trim();
  if (ev && ev.toLowerCase() !== n.toLowerCase()) return { title: ev, subtitle: n };
  return { title: n || ev || "", subtitle: "" };
}

/** "Event · Team" (or just the name) for page titles, share titles and board cards. */
export function listingHeadlineText(event: string | null | undefined, name: string | null | undefined): string {
  const h = listingHeadline(event, name);
  return joinParts([h.title, h.subtitle], " · ");
}
