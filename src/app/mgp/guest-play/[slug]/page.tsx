import type { Metadata } from "next";
import { mgpOpportunityMeta } from "@/lib/mgp-page-meta";
import { opportunityJsonLd } from "@/lib/mgp-listing-jsonld";
import { JsonLd } from "@/components/mgp/json-ld";
import GuestDetailPage from "../../../guest-play/[slug]/page";
export { generateStaticParams } from "../../../guest-play/[slug]/page";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return mgpOpportunityMeta((await params).slug);
}

// Same page as soccer-near-me.com, plus breadcrumb + SportsEvent structured data (Neil, 2026-12-17).
export default async function MgpGuestDetailPage({ params }: Props) {
  const ld = await opportunityJsonLd((await params).slug);
  return (<><JsonLd data={ld} /><GuestDetailPage params={params} /></>);
}
