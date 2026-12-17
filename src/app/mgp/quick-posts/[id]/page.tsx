import type { Metadata } from "next";
import { quickPostMeta } from "@/lib/mgp-page-meta";
export { default } from "../../../quick-posts/[id]/page";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return quickPostMeta("mgp", (await params).id);
}
