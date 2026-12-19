import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getTrainingApps } from "@/lib/db";
import { TrainingAppFilters } from "./filters";
import type { Metadata } from "next";
import { getDirectoryServiceItems } from "@/lib/directory-events";

export const revalidate = 3600;

export const metadata = pageMeta("/training-apps", "Training Apps | Soccer Near Me", "Discover soccer training apps for players, coaches, and families. Improve your game with the best tools available.");

export default async function TrainingAppsPage() {
  const apps = await getTrainingApps();
  const extra = await getDirectoryServiceItems("training-apps");
  return <Suspense><TrainingAppFilters apps={apps} extra={extra} /></Suspense>;
}
