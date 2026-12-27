import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getCamps } from "@/lib/db";
import { CampFilters } from "./filters";
import { getDirectoryEventItems } from "@/lib/directory-events";
import { todayIso } from "@/lib/event-dates";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/camps", "Soccer Camps & Clinics | MyGuestPlayers", "Find youth soccer camps, clinics, ID camps and college showcases near you. Compare dates, ages and prices, then register.");

export default async function CampsPage() {
  const camps = await getCamps();
  const clubEvents = await getDirectoryEventItems("camps"); // club/team events of this type
  return <Suspense><CampFilters camps={camps} extra={clubEvents} today={todayIso()} /></Suspense>;
}
