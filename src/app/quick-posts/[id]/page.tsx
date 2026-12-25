import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { QuickPostCard } from "@/components/mgp/quick-posts";
import { ListingLivePanel } from "@/components/mgp/share";
import { getQuickPost } from "@/lib/mgp-quick-posts";
import { quickPostMeta } from "@/lib/mgp-page-meta";

type Props = { params: Promise<{ id: string }> };
export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return quickPostMeta("snm", (await params).id);
}

export default async function QuickPostPage({ params }: Props) {
  const { id } = await params;
  const post = await getQuickPost(id);
  if (!post) notFound();
  return (
    <MgpPage>
      <a href={post.kind === "player" ? "/browse?tab=players" : "/browse?tab=teams"} className="text-[15px] font-bold text-accent hover:underline">‹ All listings</a>
      <h1 className="sr-only">{post.title}</h1>
      <div className="mt-4">
        <Suspense fallback={null}><ListingLivePanel path={`/quick-posts/${post.id}`} title={post.title} /></Suspense>
        <QuickPostCard post={post} />
      </div>
    </MgpPage>
  );
}
