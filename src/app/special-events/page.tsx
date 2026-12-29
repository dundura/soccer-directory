import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getSpecialEvents } from "@/lib/db";
import { SpecialEventFilters } from "./filters";
import { getDirectoryEventItems } from "@/lib/directory-events";
import { todayIso } from "@/lib/event-dates";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/special-events", "Soccer Events Near Me | MyGuestPlayers", "Find upcoming soccer events near you. Clinics, festivals, skills challenges, fundraisers, and more for all ages.");

export default async function SpecialEventsPage() {
  const events = await getSpecialEvents();
  const clubEvents = await getDirectoryEventItems("special-events"); // club/team events of this type
  return <Suspense><SpecialEventFilters events={events} extra={clubEvents} today={todayIso()} /></Suspense>;
}
