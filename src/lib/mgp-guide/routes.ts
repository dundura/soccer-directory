// Which MyGuestPlayers pages show the "Get the free guide" popup + inline card (client-safe).
// Neil's rule (2026-12-25): guest play pages show the ebook popup and skip the "Find my best fit" auto-popup
// (best fit stays as its in-page card). Not college pages, club pages, rankings or forms.

/** The 4 guest play articles on the MyGuestPlayers blog (src/content/mgp-blog). */
const GUEST_PLAY_POSTS = new Set([
  "what-is-a-guest-player-youth-soccer",
  "how-to-find-a-guest-player-spot",
  "guest-player-paperwork-checklist",
  "coaches-guide-to-guest-players",
]);

const PATTERNS: RegExp[] = [
  /^\/$/, // the guest play board (home)
  /^\/browse$/, // find teams / find players
  /^\/quick-posts$/,
  /^\/quick-posts\/(?!new$)[^/]+$/, // one quick post (not the form or edit)
  /^\/guest-play\/posts\/(?!new$)[^/]+$/, // one guest player post
  /^\/guest-play\/roundup\/[^/]+$/,
  /^\/guest-play\/(?!posts$|admin$|team$|roundup$)[^/]+$/, // one team's guest spot
  /^\/players\/(?!highlights$)[^/]+$/, // one player profile
];

/** "/mgp/browse" (internal rewrite path) and "/browse/" both count as "/browse". */
export function normalizeGuidePath(pathname: string | null | undefined): string {
  let p = String(pathname ?? "/").split(/[?#]/)[0] || "/";
  if (p === "/mgp" || p.startsWith("/mgp/")) p = p.slice(4) || "/";
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p || "/";
}

export function isGuestGuidePath(pathname: string | null | undefined): boolean {
  const p = normalizeGuidePath(pathname);
  const blog = /^\/blog\/([^/]+)$/.exec(p);
  if (blog) return GUEST_PLAY_POSTS.has(blog[1]);
  return PATTERNS.some((re) => re.test(p));
}
