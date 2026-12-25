import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getTikTokPages } from "@/lib/db";
import { TikTokPageFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/tiktok-pages", "Soccer TikTok Pages | MyGuestPlayers", "Discover soccer TikTok pages — training tips, match highlights, player profiles, and community content.");

export default async function TikTokPagesPage() {
  const pages = await getTikTokPages();
  return <Suspense><TikTokPageFilters pages={pages} /></Suspense>;
}
