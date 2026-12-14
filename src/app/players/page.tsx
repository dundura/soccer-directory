import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getPlayerProfiles } from "@/lib/db";
import { PlayerFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/players", "Player Profiles | Soccer Near Me", "Browse player profiles from youth soccer players looking for guest play opportunities, tryouts, and team placements.");

export default async function PlayersPage() {
  const players = await getPlayerProfiles();
  return <Suspense><PlayerFilters players={players} /></Suspense>;
}
