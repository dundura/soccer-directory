import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getEbooks } from "@/lib/db";
import { EbookFilters } from "./filters";
import type { Metadata } from "next";
import { getDirectoryServiceItems } from "@/lib/directory-events";
import { OrgOffersStrip } from "@/components/snm/offers/org-offers-strip";

export const revalidate = 3600;

export const metadata = pageMeta("/ebooks", "Ebooks | Soccer Near Me", "Download free soccer ebooks for players, coaches, and parents. Training guides, tactics, and more.");

export default async function EbooksPage() {
  const ebooks = await getEbooks();
  const extra = await getDirectoryServiceItems("ebooks");
  return <><Suspense><EbookFilters items={ebooks} /></Suspense><OrgOffersStrip items={extra} /></>;
}
