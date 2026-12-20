// Add a guest player opportunity from the Facebook group (Neil 2026-12-17).
// Neil pastes a group post + its link to Claude; Claude writes a JSON file and runs:
//   node_modules/.bin/tsx scripts/mgp-add-from-facebook.mts <env file> <listing.json>
// listing.json: { title, body, ageGroup, gender, state, eventName?, eventDates?, endsAt? (YYYY-MM-DD), originalPostUrl, originalPoster (who posted it in the group) }
// The listing is owned by Neil's account (contact messages come to him, with the listing named and linked),
// marked "Added by MyGuestPlayers", and the state's alert subscribers are emailed.
import { readFileSync } from "node:fs";

const [envFile, jsonFile] = process.argv.slice(2);
for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)="?(.*?)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const NEIL_USER_ID = "umm2em44lfell";

const L = JSON.parse(readFileSync(jsonFile, "utf8"));
const { createGuestPost } = await import("../src/lib/db.ts");
const { setPostExtras } = await import("../src/lib/mgp-engagement.ts");
const { alertSubscribersAboutListing } = await import("../src/lib/mgp-alerts.ts");
const { AGE_GROUPS, GENDERS } = await import("../src/lib/guest-community.ts");
if (!AGE_GROUPS.includes(L.ageGroup)) throw new Error("ageGroup must be one of " + AGE_GROUPS.join(", "));
if (!GENDERS.includes(L.gender)) throw new Error("gender must be Boys, Girls or Coed");
if (!/^https:\/\//.test(L.originalPostUrl || "")) throw new Error("originalPostUrl is required");

const slug = await createGuestPost({
  title: L.title, category: "Looking for Players", body: L.body,
  ageGroup: L.ageGroup, gender: L.gender, location: L.state,
  eventName: L.eventName || null, eventDates: L.eventDates || null, originalPostUrl: L.originalPostUrl,
  photos: [], videoUrl: null, position: null, level: null, playerProfileId: null,
} as never, NEIL_USER_ID);
await setPostExtras(slug, { endsAt: L.endsAt || null, addedByAdmin: true });
// Who posted it in the group, shown under "View on Facebook" so Neil can find them (2026-12-20).
if (L.originalPoster) {
  const { neon } = await import("@neondatabase/serverless");
  await neon(process.env.DATABASE_URL as string)`UPDATE guest_posts SET original_poster = ${String(L.originalPoster).slice(0, 120)} WHERE slug = ${slug}`;
}
const url = `https://myguestplayers.com/guest-play/posts/${slug}`;
const alerts = await alertSubscribersAboutListing({ kind: "team", title: L.title, url, ageGroup: L.ageGroup, gender: L.gender, state: L.state } as never);
console.log(JSON.stringify({ url, alerts }));
