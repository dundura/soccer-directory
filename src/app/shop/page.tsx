import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getMarketplaceItems } from "@/lib/db";
import { ShopFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/shop", "Recommendations | Soccer Near Me", "Recommended soccer gear and equipment from the community. Find everything your player needs.");

export default async function ShopPage() {
  const items = await getMarketplaceItems();
  return <Suspense><ShopFilters items={items} /></Suspense>;
}
