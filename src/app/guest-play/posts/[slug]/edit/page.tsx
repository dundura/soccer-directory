// Owner edits their post (Neil 2026-12-17).
import type { Metadata } from "next";
import { NewListingForm } from "@/components/mgp/new-listing-form";

export const metadata: Metadata = { title: "Edit your listing | MyGuestPlayers", robots: { index: false, follow: false } };

export default async function EditPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <NewListingForm editSlug={slug} />;
}
