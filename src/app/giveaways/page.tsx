import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getGiveaways } from "@/lib/db";
import { GiveawayFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/giveaways", "Free Giveaways | Soccer Near Me", "Browse free soccer giveaways from the community. Equipment, gear, and more.");

export default async function GiveawaysPage() {
  const giveaways = await getGiveaways();
  return <Suspense><GiveawayFilters items={giveaways} /></Suspense>;
}
