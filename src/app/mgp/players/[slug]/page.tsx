import type { Metadata } from "next";
import { mgpPlayerMeta } from "@/lib/mgp-page-meta";
export { default, generateStaticParams } from "../../../players/[slug]/page";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return mgpPlayerMeta((await params).slug);
}
