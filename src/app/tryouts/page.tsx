import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getTryouts, getClubs, getTeams } from "@/lib/db";
import { TryoutFilters } from "./filters";
import { getDirectoryEventItems } from "@/lib/directory-events";
import type { Metadata } from "next";
import { dedupeByTitle, mgpCardsForSnm } from "@/lib/shared-listings";

export const revalidate = 300; // MyGuestPlayers tryouts show within 5 minutes

export const metadata = pageMeta("/tryouts", "Soccer Tryouts Near Me | Soccer Near Me", "Find upcoming soccer tryouts for clubs and teams near you. Open tryouts, ID sessions, and combines for all ages.");

export default async function TryoutsPage() {
  const [tryouts, clubs, teams, clubEvents, mgp] = await Promise.all([
    getTryouts(), getClubs(), getTeams(),
    getDirectoryEventItems("tryouts"), // club/team events of this type
    mgpCardsForSnm("tryouts"), // tryout events/posts made on MyGuestPlayers (one record, both sites)
  ]);
  const key = (name: string, state?: string | null) => `${name} ${state || ""}`;
  const extra = [...clubEvents, ...dedupeByTitle(mgp, (x) => key(x.name, x.values.state), [...tryouts.map((t) => key(t.name, t.state)), ...clubEvents.map((e) => key(e.name, e.values.state))])];
  return <Suspense><TryoutFilters tryouts={tryouts} clubs={clubs} teams={teams} extra={extra} /></Suspense>;
}
