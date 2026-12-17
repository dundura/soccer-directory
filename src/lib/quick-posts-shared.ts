// Quick Posts: constants, types and text helpers. Safe on client and server.

export const QUICK_POST_MAX = 500;
export const QUICK_POST_TITLE_MAX = 100;
export const QUICK_POST_DAYS = 30;
export const QUICK_POST_KINDS = { team: "Team looking for players", player: "Player or parent looking for a team" } as const;
export type QuickPostKind = keyof typeof QUICK_POST_KINDS;

export type QuickPost = {
  id: string;
  userId: string;
  kind: QuickPostKind;
  message: string;
  title: string;
  gender?: string;
  ages: string[];
  states: string[];
  city?: string;
  eventDates?: string;
  teamName?: string;
  addedByAdmin: boolean;
  originalPostUrl?: string;
  /** Optional highlight / team video link. */
  videoUrl?: string;
  /** Up to 3 social profile links (Instagram, Facebook, TikTok, YouTube, X or any site). */
  socialLinks: string[];
  posterFirstName?: string;
  expiresAt: string;
  filledAt?: string;
  createdAt: string;
  contactCount: number;
};

export const QUICK_POST_SOCIAL_MAX = 3;

export type SocialSite = "instagram" | "facebook" | "tiktok" | "youtube" | "x" | "link";

/** Which site a social link points at (for its icon and label). */
export function socialSite(url: string): { site: SocialSite; label: string } {
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { /* */ }
  const is = (d: string) => host === d || host.endsWith("." + d);
  if (is("instagram.com")) return { site: "instagram", label: "Instagram" };
  if (is("facebook.com") || is("fb.com")) return { site: "facebook", label: "Facebook" };
  if (is("tiktok.com")) return { site: "tiktok", label: "TikTok" };
  if (is("youtube.com") || is("youtu.be")) return { site: "youtube", label: "YouTube" };
  if (is("x.com") || is("twitter.com")) return { site: "x", label: "X" };
  return { site: "link", label: host || "Website" };
}

/** Plain text, collapsed whitespace per line, no control characters. */
export function cleanMessage(raw: string): string {
  return raw.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** First line of the message, up to 100 characters (cut at a word where possible). */
export function deriveTitle(message: string): string {
  const first = (message.split("\n").find((l) => l.trim()) || message).trim();
  if (first.length <= QUICK_POST_TITLE_MAX) return first;
  // A long first line: use its first sentence when that fits.
  const sentence = first.match(/^.{10,}?[.?!](?=\s|$)/)?.[0];
  if (sentence && sentence.length <= QUICK_POST_TITLE_MAX) return sentence.trim();
  const cut = first.slice(0, QUICK_POST_TITLE_MAX - 1);
  const sp = cut.lastIndexOf(" ");
  return (sp > 60 ? cut.slice(0, sp) : cut).trim() + "…";
}

/** "2 h ago", "3 d ago". */
export function timeAgo(when: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(when).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); if (d < 30) return `${d} d ago`;
  return new Date(when).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
