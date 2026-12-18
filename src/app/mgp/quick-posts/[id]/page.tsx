import type { Metadata } from "next";
import { quickPostMeta } from "@/lib/mgp-page-meta";
import { quickPostJsonLd } from "@/lib/mgp-listing-jsonld";
import { JsonLd } from "@/components/mgp/json-ld";
import QuickPostPage from "../../../quick-posts/[id]/page";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return quickPostMeta("mgp", (await params).id);
}

// Same page as soccer-near-me.com, plus breadcrumb structured data (Neil, 2026-12-17).
export default async function MgpQuickPostPage({ params }: Props) {
  const ld = await quickPostJsonLd((await params).id);
  return (<><JsonLd data={ld} /><QuickPostPage params={params} /></>);
}
