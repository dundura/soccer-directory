import type { Metadata } from "next";
import { guestPostMeta } from "@/lib/mgp-page-meta";
export { default } from "../../../../guest-play/posts/[slug]/page";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return guestPostMeta("mgp", (await params).slug);
}
