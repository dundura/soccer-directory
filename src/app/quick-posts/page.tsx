// Quick Posts board: short "want ads" from teams and players/parents. Both hosts.
import { Suspense } from "react";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MyQuickPosts, QuickPostBoard } from "@/components/mgp/quick-posts";
import { QuickPostAdminLink } from "@/components/mgp/quick-post-admin-link";
import { getLiveQuickPosts } from "@/lib/mgp-quick-posts";
import { quickPostsMeta } from "@/lib/mgp-page-meta";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute
export const metadata = quickPostsMeta("snm");

export default async function QuickPostsPage() {
  const posts = await getLiveQuickPosts();
  return (
    <MgpPage>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-[48px] font-extrabold tracking-tight text-primary leading-tight">Quick Posts</h1>
          <p className="mt-2 text-lg text-primary">Short notes from teams looking for players and players or parents looking for a team.</p>
        </div>
        <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
          <a href="/quick-posts/new" className="rounded-lg bg-accent px-7 py-3.5 text-center text-[17px] font-bold text-white hover:bg-accent-hover">Write a Quick Post</a>
          <QuickPostAdminLink />
        </div>
      </div>
      <div className="mt-8">
        <Suspense fallback={null}><MyQuickPosts /></Suspense>
        <QuickPostBoard posts={posts} />
      </div>
    </MgpPage>
  );
}
