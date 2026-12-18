import type { Metadata } from "next";
import { mgpPlayerMeta } from "@/lib/mgp-page-meta";
import { playerJsonLd } from "@/lib/mgp-listing-jsonld";
import { JsonLd } from "@/components/mgp/json-ld";
import PlayerDetailPage from "../../../players/[slug]/page";
export { generateStaticParams } from "../../../players/[slug]/page";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return mgpPlayerMeta((await params).slug);
}

// Same page as soccer-near-me.com, plus breadcrumb structured data (Neil, 2026-12-17).
export default async function MgpPlayerPage({ params }: Props) {
  const ld = await playerJsonLd((await params).slug);
  return (<><JsonLd data={ld} /><PlayerDetailPage params={params} /></>);
}
