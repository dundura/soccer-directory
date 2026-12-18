import type { Metadata } from "next";
import { guestPostMeta } from "@/lib/mgp-page-meta";
import { guestPostJsonLd } from "@/lib/mgp-listing-jsonld";
import { JsonLd } from "@/components/mgp/json-ld";
import GuestPostDetailPage from "../../../../guest-play/posts/[slug]/page";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return guestPostMeta("mgp", (await params).slug);
}

// Same page as soccer-near-me.com, plus breadcrumb (and SportsEvent for team posts) structured data (Neil, 2026-12-17).
export default async function MgpGuestPostPage({ params }: Props) {
  const ld = await guestPostJsonLd((await params).slug);
  return (<><JsonLd data={ld} /><GuestPostDetailPage params={params} /></>);
}
