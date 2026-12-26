// Default pictures for MyGuestPlayers listings without their own (Neil 2026-12-20):
// "thumb" = Soccer-Listing-Photos (list thumbnails), "inner" = MyGuestPlayers-Inner-Images (listing page).
// Both sets share file names, and the listing's path picks the photo, so a listing shows the same photo in both places.
const NAMES = ["01-girls-futsal.webp", "02-boys-futsal-keeper.webp", "03-girls-futsal-duel.webp", "04-boys-futsal-shot.webp", "05-boys-dribble.webp", "06-girls-strike.webp", "07-boys-duel.webp", "08-girls-goalkeeper.webp", "09-girls-celebration.webp", "10-coach-and-players.webp", "11-team-huddle.webp", "12-boys-high-five.webp", "13-cleat-and-ball.webp", "14-juggling.webp", "15-cone-drill.webp", "16-goal-net.webp", "17-boys-goalkeeper.webp", "18-girls-duel.webp", "19-header.webp", "20-corner-kick.webp"];

/** Girls listings get a girls photo, boys listings a boys photo (Neil 2026-12-26). hint: title/gender text; the path is checked too. */
export function genderedNames(text: string, names: string[] = NAMES): string[] {
  const t = text.toLowerCase();
  const girls = /\bgirls?\b|\bwomen|\bfemale|-girls?-|-girls?$/.test(t);
  const boys = /\bboys?\b|\bmen\b|\bmale\b|-boys?-|-boys?$/.test(t);
  if (girls && !boys) return names.filter((n) => n.includes("-girls-"));
  if (boys && !girls) return names.filter((n) => n.includes("-boys-"));
  return names;
}

export function defaultListingImage(path: string, kind: "thumb" | "inner", hint = ""): string {
  let h = 0;
  for (let i = 0; i < path.length; i++) h = (h * 31 + path.charCodeAt(i)) >>> 0;
  const pool = genderedNames(`${hint} ${path}`);
  return `/myguestplayers-assets/listing-${kind === "thumb" ? "thumbs" : "inner"}/${pool[h % pool.length]}`;
}
