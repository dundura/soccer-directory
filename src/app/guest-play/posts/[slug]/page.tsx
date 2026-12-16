import { getGuestPostBySlug, incrementGuestPostViewCount, getGuestPostComments, getPlayerProfileById } from "@/lib/db";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PLAYER_SEEKING_TEAM, TEAM_SEEKING_PLAYERS } from "@/lib/types";
import { MgpPage, MgpBackLink, MgpButton, MgpEyebrow, OriginalPostLink, PostPhotos, metaLine } from "@/components/mgp/mgp-ui";
import { TeamListingView } from "@/components/mgp/team-listing-view";
import { VideoEmbed } from "@/components/profile-ui";
import { GuestPostComments } from "./guest-post-comments";
import { RequestSpotForm } from "../../[slug]/request-spot-form";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getGuestPostBySlug(slug);
  if (!post) return {};
  return {
    title: `${post.title} | Guest Player Posts | Soccer Near Me`,
    description: post.body.substring(0, 160),
  };
}

const ageGender = (a?: string, g?: string) => [a, g].filter(Boolean).join(" ");

export default async function GuestPostDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getGuestPostBySlug(slug);
  if (!post) notFound();

  await incrementGuestPostViewCount(slug);
  const isTeamPost = post.category === TEAM_SEEKING_PLAYERS;
  const isPlayerPost = post.category === PLAYER_SEEKING_TEAM;
  const isListing = isTeamPost || isPlayerPost;
  // Comment threads stay on the older forum categories (and on any post that already has replies).
  const showComments = !isListing || post.commentCount > 0;
  const comments = showComments ? await getGuestPostComments(post.id) : [];

  const commentsBlock = showComments ? (
    <div className="mt-10">
      <GuestPostComments
        postId={post.id}
        postSlug={slug}
        postUserId={post.userId}
        initialComments={comments.map((c) => ({ id: c.id, body: c.body, userId: c.userId, userName: c.userName, createdAt: c.createdAt }))}
      />
    </div>
  ) : null;

  if (isTeamPost) {
    return (
      <MgpPage>
        <TeamListingView
          eyebrow="Team listing"
          titleText={post.title}
          title={<h1 className="text-3xl sm:text-[42px] font-bold leading-tight text-primary">{post.title}</h1>}
          subtitle={metaLine([ageGender(post.ageGroup, post.gender), post.location])}
          event={post.eventName}
          dates={post.eventDates}
          level={post.level}
          positions={post.position}
          description={post.body}
          photos={post.photos}
          videoUrl={post.videoUrl}
          originalPostUrl={post.originalPostUrl}
          requestForm={<RequestSpotForm kind="post" slug={slug} teamName={post.title} tournament={post.eventName || post.title} />}
        />
        {commentsBlock}
      </MgpPage>
    );
  }

  const profile = post.playerProfileId ? await getPlayerProfileById(post.playerProfileId).catch(() => null) : null;
  const contactBlocked = profile ? !profile.contactAvailable : false;
  const details = metaLine([
    post.position && `Position: ${post.position}`,
    post.eventName && `Event: ${post.eventName}`,
    post.eventDates && `Dates: ${post.eventDates}`,
  ]);

  return (
    <MgpPage>
      <MgpBackLink href={isPlayerPost ? "/guest-play?view=players#listings" : "/guest-play/posts"}>
        {isPlayerPost ? "All player posts" : "All guest player posts"}
      </MgpBackLink>
      <MgpEyebrow>{isPlayerPost ? "Player post" : post.category}</MgpEyebrow>
      <h1 className="text-3xl sm:text-[34px] font-bold leading-tight text-primary">{post.title}</h1>
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-gray-200">
        <div className="min-w-0">
          {isListing && <p className="text-lg font-bold text-primary">{metaLine([ageGender(post.ageGroup, post.gender), post.level, post.location])}</p>}
          {details && <p className="text-[15px] text-primary mt-0.5">{details}</p>}
          <p className="text-[17px] text-muted mt-0.5">
            {isPlayerPost ? "Posted by a parent/guardian" : `Posted by ${post.userName} · ${new Date(post.createdAt).toLocaleDateString()}`}
          </p>
        </div>
        <div className="shrink-0">
          <MgpButton href={`/contact/guestpost/${slug}`} disabled={contactBlocked} disabledLabel="This player is not accepting messages right now">
            Contact parent/guardian
          </MgpButton>
          {contactBlocked && <p className="mt-1.5 text-sm text-muted sm:text-right">Not accepting messages right now</p>}
        </div>
      </div>

      <div className="py-5 space-y-6">
        <p className="text-lg sm:text-[21px] leading-relaxed text-primary whitespace-pre-line">{post.body}</p>
        <PostPhotos photos={post.photos} alt={post.title} />
        {post.videoUrl && <VideoEmbed url={post.videoUrl} />}
      </div>

      {(post.originalPostUrl || profile) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-gray-200 pt-6 pb-2">
          <div><OriginalPostLink url={post.originalPostUrl} /></div>
          {profile && (
            <a href={`/players/${profile.slug}`} className="inline-flex items-center gap-2 text-[17px] font-bold text-primary hover:text-accent sm:mr-14">
              View player profile <span aria-hidden="true">→</span>
            </a>
          )}
        </div>
      )}
      {commentsBlock}
    </MgpPage>
  );
}
