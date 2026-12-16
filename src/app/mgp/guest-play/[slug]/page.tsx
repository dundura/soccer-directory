import type { Metadata } from "next";
import { mgpOpportunityMeta } from "@/lib/mgp-page-meta";
export { default, generateStaticParams } from "../../../guest-play/[slug]/page";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return mgpOpportunityMeta((await params).slug);
}
