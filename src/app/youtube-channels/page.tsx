import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getYoutubeChannels } from "@/lib/db";
import { YoutubeChannelFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/youtube-channels", "Soccer YouTube Channels | Soccer Near Me", "Discover YouTube channels covering soccer skills, coaching, match analysis, college recruiting, and more.");

export default async function YoutubeChannelsPage() {
  const channels = await getYoutubeChannels();
  return <Suspense><YoutubeChannelFilters channels={channels} /></Suspense>;
}
