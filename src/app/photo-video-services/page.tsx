import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getPhotoVideoServices } from "@/lib/db";
import { PhotoVideoFilters } from "./filters";
import type { Metadata } from "next";
import { getDirectoryServiceItems } from "@/lib/directory-events";

export const revalidate = 3600;

export const metadata = pageMeta("/photo-video-services", "Photo & Video Services | Soccer Near Me", "Find soccer photographers, videographers, highlight reels, and event coverage services.");

export default async function PhotoVideoServicesPage() {
  const services = await getPhotoVideoServices();
  const extra = await getDirectoryServiceItems("photo-video-services");
  return <Suspense><PhotoVideoFilters services={services} extra={extra} /></Suspense>;
}
