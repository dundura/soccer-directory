import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getFutsalTeams } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FutsalFilters } from "./filters";
import { getDirectoryEventItems } from "@/lib/directory-events";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/futsal", "Futsal Teams | MyGuestPlayers", "Find futsal teams looking for players. Browse by age group, level, gender, and location.", "/blog-headers/soccer-close-control-dribbling-088.webp");

export default async function FutsalPage() {
  const teams = await getFutsalTeams();
  const clubEvents = await getDirectoryEventItems("futsal"); // club/team events of this type
  return (
    <>
      <PageHeader
        title="Futsal Teams"
        description="Find futsal teams looking for players. Filter by age group, level, and location."
        listingCount={teams.length}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <Suspense><FutsalFilters teams={teams} extra={clubEvents} /></Suspense>
      </div>
    </>
  );
}
