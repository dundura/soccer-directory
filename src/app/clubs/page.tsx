import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getClubs } from "@/lib/db";
import { ClubFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/clubs", "Youth Soccer Clubs | MyGuestPlayers", "Find youth soccer clubs near you. Browse verified clubs across ECNL, MLS Next, GA, and recreational leagues.");

export default async function ClubsPage() {
  const clubs = await getClubs();
  return <Suspense><ClubFilters clubs={clubs} /></Suspense>;
}
