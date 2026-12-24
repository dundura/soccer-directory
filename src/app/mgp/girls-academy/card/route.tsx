// Share card for the Girls Academy clubs pillar post (see components/blog/ga-card.tsx).
import { gaCard } from "@/components/blog/ga-card";
import { GA_CONFERENCES, gaProfiles } from "@/data/ga-profiles";

export async function GET(req: Request) {
  return gaCard(req, "Girls Academy Clubs", `Full list + rankings · ${gaProfiles().length} clubs · ${GA_CONFERENCES.length} conferences`);
}
