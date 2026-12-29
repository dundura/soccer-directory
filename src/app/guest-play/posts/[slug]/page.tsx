import { getGuestPostBySlug, incrementGuestPostViewCount, getGuestPostComments, getPlayerProfileById, getTeamById } from "@/lib/db";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PLAYER_SEEKING_TEAM, TEAM_SEEKING_PLAYERS } from "@/lib/types";
import { MgpPage, MgpTitleHero, MgpButton, MgpEyebrow, MgpVideo, OriginalPostLink, PostPhotos } from "@/components/mgp/mgp-ui";
import { TeamListingView, StatusPill, ClosedNotice } from "@/components/mgp/team-listing-view";
import { defaultListingImage } from "@/lib/mgp-default-images";
import { playerAvatarSrc } from "@/lib/mgp-avatars";
import { ListingAbout, ListingFacts, UpcomingEvents, aboutTitle, monthDay } from "@/components/mgp/listing-detail";
import { MgpBoardLink } from "@/components/mgp/mgp-host";
import { splitTitleLocation, withPeriod } from "@/lib/listing-frame";
import { ListingSideImage } from "@/components/mgp/listing-side";
import { ListingUpdates } from "@/components/mgp/listing-updates";
import { getListingUpdates } from "@/lib/listing-updates";
import { hasEnded } from "@/lib/listing-dates";
import { postEventList } from "@/lib/post-events";
import { getRequestCount } from "@/lib/mgp-engagement";
import { DeleteAccountButton, EditPostLink, MarkFilledButton } from "@/components/mgp/mark-filled";
import { ListingLivePanel, ShareButton } from "@/components/mgp/share";
import { Suspense } from "react";
import { GuestPostComments } from "./guest-post-comments";
import { RequestSpotForm } from "../../[slug]/request-spot-form";
import { guestPostMeta } from "@/lib/mgp-page-meta";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return guestPostMeta("snm", slug);
}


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

  // Only team posts expire (after their event dates); player posts stay up (Neil 2026-12-17).
  const status = post.filledAt ? "filled" as const : !isPlayerPost && hasEnded({ endsAt: post.endsAt, dates: post.eventDates }) ? "ended" as const : undefined;
  // Players: "Hide listing" instead of Mark as filled (Neil 2026-12-17).
  const markFilled = isListing ? <MarkFilledButton ownerId={post.userId} kind="post" id={post.id} slug={slug} filled={!!post.filledAt} labels={isPlayerPost ? ["Hide listing", "Show listing"] : undefined}
    confirmText={isPlayerPost ? "Teams won't see it or be able to message you. You'll still get email alerts, and you can show it again any time." : undefined} /> : null;

  // Hero: a location at the end of the title goes on a smaller line (Neil 2026-12-26).
  const heroTitle = splitTitleLocation(post.title, [post.location]);
  // Image above the side card: the owner's own, else the branded tile (Neil 2026-12-26).
  const sideImage = isListing ? <ListingSideImage src={post.sideImage} alt={post.title} ownerId={post.userId} kind="post" id={post.id} slug={slug} fallback={defaultListingImage(`/guest-play/posts/${slug}`, "thumb", `${post.gender || ""} ${post.title}`)} /> : undefined;
  // Details card rows (approved design, Neil 2026-12-26). Email / phone are never shown: Contact handles that.
  const genderWord = (one: boolean) => {
    const g = (post.gender || "").trim().toLowerCase();
    if (["boys", "boy", "male", "m"].includes(g)) return one ? "Boy" : "Boys";
    if (["girls", "girl", "female", "f"].includes(g)) return one ? "Girl" : "Girls";
    return post.gender;
  };
  const contactName = post.originalPoster || (!post.addedByAdmin ? post.userName : "");
  const facts = (
    <ListingFacts event={post.eventName}
      tags={isPlayerPost ? [post.ageGroup, genderWord(true), post.position, post.level] : [[post.ageGroup, genderWord(false)].filter(Boolean).join(" "), post.level, post.position]}
      dates={post.eventDates} where={post.location} website={post.websiteUrl} contact={contactName} />
  );
  // A post that lists its events ("1. Name: dates") gets one row each; otherwise one post = one row
  // (none when the post names no event or dates).
  const listedEvents = isListing ? postEventList(post.body, post.createdAt) : [];
  const eventsBlock = listedEvents.length ? (
    <UpcomingEvents rows={listedEvents.map((e, i) => ({ key: `post-${i}`, date: monthDay(e.start), name: e.name, meta: e.ended ? `${e.dates} · Event ended` : e.dates, closed: e.ended }))} />
  ) : isListing && (post.eventName || post.eventDates) ? (
    <UpcomingEvents rows={[{ key: "post", date: monthDay("", post.eventDates), name: post.eventName || "Guest play", meta: [post.eventDates, post.location].filter(Boolean).join(" · ") }]} />
  ) : null;

  if (isTeamPost) {
    const requestCount = await getRequestCount("post", slug);
    // The team's Soccer Near Me page (one team, two sites; Neil 2026-12-17).
    const team = post.teamId ? await getTeamById(post.teamId).catch(() => null) : null;
    const updates = await getListingUpdates("post", post.id);
    return (
      <TeamListingView
          sharePath={`/guest-play/posts/${slug}`}
          trip={/^abroad$/i.test((post.location || "").trim())}
          showcase={/showcase/i.test(`${post.eventName || ""} ${post.title || ""}`)}
          status={status}
          requestCount={requestCount}
          addedByAdmin={post.addedByAdmin}
          ownerControls={markFilled}
          titleText={post.title}
          title={heroTitle.name}
          titleName={heroTitle.name}
          titleSub={heroTitle.loc || post.location}
          sideImage={sideImage}
          facts={facts}
          aboutTitle={team?.name ? `About ${team.name}` : "About the team"}
          eventsList={eventsBlock}
          updates={<ListingUpdates updates={updates} ownerId={post.userId} kind="post" id={post.id} />}
          heroPos={post.heroPos}
          heroMove={{ ownerId: post.userId, kind: "post", id: post.id }}
          teamProfile={team ? { name: team.name, href: `https://myguestplayers.com/teams/${team.slug}`, logo: team.logo } : undefined}
          description={post.body}
          image={post.photos?.[0]}
          photos={post.photos?.slice(1)}
          videoUrl={post.videoUrl}
          originalPostUrl={post.originalPostUrl}
          originalPoster={post.originalPoster}
          websiteUrl={post.websiteUrl}
          requestForm={<RequestSpotForm kind="post" slug={slug} teamName={post.title} tournament={post.eventName || post.title} />}
        >
          {commentsBlock}
        </TeamListingView>
    );
  }

  const profile = post.playerProfileId ? await getPlayerProfileById(post.playerProfileId).catch(() => null) : null;
  const contactBlocked = profile ? !profile.contactAvailable : false;

  const contactButton = (
    <MgpButton href={`/contact/guestpost/${slug}`} disabled={contactBlocked || (isListing && !!status)}
      disabledLabel={isListing && status ? (isPlayerPost ? "Not looking right now" : status === "filled" ? "This listing is filled" : "This listing has ended") : "This player is not accepting messages right now"}>
      Contact
    </MgpButton>
  );
  const contactNote = isListing && status ? (isPlayerPost ? "Not looking right now" : status === "filled" ? "Filled" : "This listing has ended")
    : contactBlocked ? "Not accepting messages right now" : "";
  // Hero: title only, photo on the right (Neil 2026-12-26). Players: the 4 lines + Contact on the right.
  const avatar = isPlayerPost && !post.photos?.[0] ? playerAvatarSrc(post) : undefined;
  const heroImg = post.photos?.[0] || defaultListingImage(`/guest-play/posts/${slug}`, "inner", `${post.gender || ""} ${post.title}`);
  const hero = <MgpTitleHero title={withPeriod(heroTitle.name)} sub={heroTitle.loc || (isListing ? post.location : undefined)} image={heroImg} pic={post.photos?.[0] || avatar || heroImg} />;
  const top = (
    <>
      <MgpBoardLink href={isPlayerPost ? "/guest-play?view=players#listings" : "/guest-play"}>‹ {isPlayerPost ? "All player posts" : "All guest play listings"}</MgpBoardLink>
      {!isPlayerPost && (
        <div className="mg-owner flex items-start gap-4">
          <ShareButton path={`/guest-play/posts/${slug}`} title={post.title} />
          {isListing && <EditPostLink ownerId={post.userId} slug={slug} dark />}
          {markFilled}
        </div>
      )}
    </>
  );
  const side = isPlayerPost ? (
    <>
      {/* The avatar the player picked (no photo of their own) is the hero's profile picture. */}
      {facts}
      <div className="[&_a]:!w-full [&_button]:!w-full">{contactButton}</div>
      {contactNote && <p className="-mt-2 text-sm text-muted">{contactNote}</p>}
      {(profile || post.originalPostUrl) && (
        <div className="mg-sidelinks">
          {profile && <a href={`/players/${profile.slug}`}>View player profile ›</a>}
          {post.originalPostUrl && <span><OriginalPostLink url={post.originalPostUrl} by={post.originalPoster} /></span>}
        </div>
      )}
    </>
  ) : undefined;

  return (
    <MgpPage hero={hero} top={top} side={side} sideImage={side ? sideImage : undefined}>
      {isPlayerPost ? (
        <div className="space-y-5">
          {post.body && <ListingAbout title={aboutTitle(profile?.playerName || heroTitle.name)}>{post.body}</ListingAbout>}
          {eventsBlock}
          <PostPhotos photos={post.photos} alt={post.title} />
          <MgpVideo url={post.videoUrl} />
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-gray-200">
            <div className="min-w-0">
              <MgpEyebrow>{post.category}</MgpEyebrow>
              {isListing && status && <StatusPill status={status} />}
              <p className="text-[15px] text-muted">
                {post.addedByAdmin ? [[post.ageGroup, post.gender].filter(Boolean).join(" "), post.location, post.eventDates].filter(Boolean).join(" · ") : `Posted by ${post.userName} · ${new Date(post.createdAt).toLocaleDateString()}`}
              </p>
            </div>
            <div className="shrink-0">
              {contactButton}
              {contactNote && <p className="mt-1.5 text-sm text-muted sm:text-right">{contactNote}</p>}
            </div>
          </div>
          {isListing && <Suspense fallback={null}><ListingLivePanel path={`/guest-play/posts/${slug}`} title={post.title} /></Suspense>}
          <div className="py-5 space-y-6">
            <p className="text-lg sm:text-[21px] leading-relaxed text-primary whitespace-pre-line">{post.body}</p>
            <PostPhotos photos={post.photos} alt={post.title} />
            <MgpVideo url={post.videoUrl} />
          </div>
        </>
      )}

      {!isListing && post.originalPostUrl && (
        <div className="border-t border-gray-200 pt-6 pb-2 text-[17px] font-bold"><OriginalPostLink url={post.originalPostUrl} by={post.originalPoster} /></div>
      )}
      {profile && !isPlayerPost && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-4 border-t border-gray-200 pt-6 pb-2">
          {profile && (
            <a href={`/players/${profile.slug}`} className="inline-flex items-center gap-2 text-[17px] font-bold text-primary hover:text-accent sm:mr-14">
              View player profile <span aria-hidden="true">→</span>
            </a>
          )}
        </div>
      )}
      {isListing && status && !isPlayerPost && <ClosedNotice status={status} />}
      {/* Players: Hide listing sits at the bottom of the page (Neil 2026-12-17). */}
      {isPlayerPost && <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-gray-200 pt-5 [&_button]:!text-accent [&_div]:!text-left"><EditPostLink ownerId={post.userId} slug={slug} dark /><span className="flex items-center gap-6">{markFilled}<DeleteAccountButton ownerId={post.userId} /></span></div>}
      {/* No alerts sign-up box on listing pages (Neil 2026-12-26); it stays in the footer. */}
      <AmazonPicksStrip site="mgp" placement="inline" />
      {commentsBlock}
    </MgpPage>
  );
}
