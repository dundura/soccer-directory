import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getPhotoVideoServices } from "@/lib/db";
import { PhotoVideoFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/photo-video-services", "Photo & Video Services | MyGuestPlayers", "Find soccer photographers, videographers, highlight reels, and event coverage services.");

export default async function PhotoVideoServicesPage() {
  const services = await getPhotoVideoServices();
  return <Suspense><PhotoVideoFilters services={services} /></Suspense>;
}
