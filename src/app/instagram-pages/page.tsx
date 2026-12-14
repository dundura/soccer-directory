import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getInstagramPages } from "@/lib/db";
import { InstagramPageFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/instagram-pages", "Soccer Instagram Pages | Soccer Near Me", "Discover soccer Instagram pages — training tips, match highlights, player profiles, and community content.");

export default async function InstagramPagesPage() {
  const pages = await getInstagramPages();
  return <Suspense><InstagramPageFilters pages={pages} /></Suspense>;
}
