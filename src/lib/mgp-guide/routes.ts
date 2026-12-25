// Which MyGuestPlayers pages show which free-guide popup + inline card (client-safe).
// Neil's rules (2026-12-25): one ebook popup per page; on these pages the ebook popup shows and the "Find my best fit"
// auto-popup is skipped (best fit stays as its in-page card); never a college popup on club pages.
//   Guest play guide (Top 10 tournaments + showcases): guest play pages. Not college, club, rankings or form pages.
//   Club guide (Find Your Club): club pages - /clubs (the one club search), /clubs/<slug> (club profiles) and
//   /top-soccer-clubs (the book's own web page: there the popup opens on scroll only, no timer). Not team pages,
//   rankings or the ranked-club profiles (/ecnl, /girls-academy, /mls-next), which are kept for the other ebooks.
//   Futsal guide (Top Youth Futsal Clubs in the U.S.): futsal pages - /futsal (the futsal team directory) and
//   /futsal/<slug> (each futsal team page). Not /api/futsal, and no other page.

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

const CLUB_PATTERNS: RegExp[] = [
  /^\/clubs$/, // club search (myguestplayers.com/clubs -> app/mgp/clubs)
  /^\/clubs\/[^/]+$/, // one club profile (app/clubs/[slug])
  /^\/top-soccer-clubs$/,
];

export function isClubGuidePath(pathname: string | null | undefined): boolean {
  const p = normalizeGuidePath(pathname);
  return CLUB_PATTERNS.some((re) => re.test(p));
}

/** The club guide's popup waits for the scroll rule only on the page that is the book itself. */
export const clubGuideScrollOnly = (pathname: string | null | undefined) => normalizeGuidePath(pathname) === "/top-soccer-clubs";

const FUTSAL_PATTERNS: RegExp[] = [
  /^\/futsal$/, // futsal team directory (app/futsal)
  /^\/futsal\/[^/]+$/, // one futsal team (app/futsal/[slug])
];

export function isFutsalGuidePath(pathname: string | null | undefined): boolean {
  const p = normalizeGuidePath(pathname);
  return FUTSAL_PATTERNS.some((re) => re.test(p));
}

/** Any free-guide popup on this page (best fit skips its auto-popup there). */
export const isEbookPopupPath = (pathname: string | null | undefined) =>
  isGuestGuidePath(pathname) || isClubGuidePath(pathname) || isFutsalGuidePath(pathname);
