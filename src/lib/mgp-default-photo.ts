// Listings without their own picture get one of 20 soccer photos (Soccer-Listing-Photos, Neil 2026-12-20),
// always the same one for the same listing. Neil 2026-12-23: home page previews must always show an image.
const DEFAULT_THUMBS = ["01-girls-futsal.webp", "02-boys-futsal-keeper.webp", "03-girls-futsal-duel.webp", "04-boys-futsal-shot.webp", "05-boys-dribble.webp", "06-girls-strike.webp", "07-boys-duel.webp", "08-girls-goalkeeper.webp", "09-girls-celebration.webp", "10-coach-and-players.webp", "11-team-huddle.webp", "12-boys-high-five.webp", "13-cleat-and-ball.webp", "14-juggling.webp", "15-cone-drill.webp", "16-goal-net.webp", "17-boys-goalkeeper.webp", "18-girls-duel.webp", "19-header.webp", "20-corner-kick.webp"];

/** Card-size (thumbs) or large (inner) default soccer photo for a listing, picked by its id. */
export function mgpDefaultPhoto(key: string | number, size: "thumb" | "inner" = "inner"): string {
  const s = String(key);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return `/myguestplayers-assets/${size === "thumb" ? "listing-thumbs" : "listing-inner"}/${DEFAULT_THUMBS[h % DEFAULT_THUMBS.length]}`;
}
