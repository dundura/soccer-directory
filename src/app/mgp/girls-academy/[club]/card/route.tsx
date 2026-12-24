// Share card for a Girls Academy club profile page (see components/blog/ga-card.tsx).
import { gaCard } from "@/components/blog/ga-card";
import { gaCrestPng, gaPlace, gaProfile, gaProfiles } from "@/data/ga-profiles";

type Ctx = { params: Promise<{ club: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { club: slug } = await params;
  const club = gaProfile(slug);
  if (!club) return new Response("Not found", { status: 404 });
  const line = [`#${club.r} of ${gaProfiles().length} GA clubs`, gaPlace(club)].filter(Boolean).join(" · ");
  return gaCard(req, club.n, line, gaCrestPng(club.slug));
}
