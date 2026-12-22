import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getFutsalTeams } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FutsalFilters } from "./filters";
import { getDirectoryEventItems } from "@/lib/directory-events";
import type { Metadata } from "next";
import { dedupeByTitle, mgpCardsForSnm } from "@/lib/shared-listings";

export const revalidate = 300; // MyGuestPlayers futsal listings show within 5 minutes

export const metadata = pageMeta("/futsal", "Futsal Teams | Soccer Near Me", "Find futsal teams looking for players. Browse by age group, level, gender, and location.");

export default async function FutsalPage() {
  const [teams, clubEvents, mgp] = await Promise.all([
    getFutsalTeams(),
    getDirectoryEventItems("futsal"), // club/team events of this type
    mgpCardsForSnm("futsal"), // MyGuestPlayers guest play listings that mention futsal (one record, both sites)
  ]);
  const extra = [...clubEvents, ...dedupeByTitle(mgp, (x) => x.name, [...teams.map((t) => t.name), ...clubEvents.map((e) => e.name)])];
  return (
    <>
      <PageHeader
        title="Futsal Teams"
        description="Find futsal teams looking for players. Filter by age group, level, and location."
        listingCount={teams.length + extra.length}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <Suspense><FutsalFilters teams={teams} extra={extra} /></Suspense>
      </div>
    </>
  );
}
