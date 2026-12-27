import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getTournaments } from "@/lib/db";
import { TournamentFilters } from "./filters";
import { getDirectoryEventItems } from "@/lib/directory-events";
import { todayIso } from "@/lib/event-dates";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/tournaments", "Soccer Tournaments | MyGuestPlayers", "Find youth soccer tournaments near you. Browse by level, age group, format, and location.");

export default async function TournamentsPage() {
  const tournaments = await getTournaments();
  const clubEvents = await getDirectoryEventItems("tournaments"); // club/team events of this type
  // One heading only: the DirectoryView hero (the old navy PageHeader band above it was a duplicate).
  return <Suspense><TournamentFilters tournaments={tournaments} extra={clubEvents} today={todayIso()} /></Suspense>;
}
