import { pageMeta } from "@/lib/og";
import { joinParts, listingHeadline } from "@/lib/listing-text";
import { normalizeState } from "@/lib/guest-community";
import { eventAgeGender, eventLocation, getEventsByListing, openEvents } from "@/lib/guest-events";
import { hasEnded } from "@/lib/listing-dates";
import { getFilledThisMonth } from "@/lib/mgp-engagement";
import { AlertSignup } from "@/components/mgp/alert-signup";
import { QuickPostCard } from "@/components/mgp/quick-posts";
import { getLiveQuickPosts } from "@/lib/mgp-quick-posts";
import { Suspense } from "react";
import { getGuestOpportunities, getGuestPosts } from "@/lib/db";
import { MgpPage, metaLine } from "@/components/mgp/mgp-ui";
import { PLAYER_SEEKING_TEAM, TEAM_SEEKING_PLAYERS } from "@/lib/types";
import { locationRegion } from "@/lib/guest-community";
import { CommunityBoard, type BoardItem } from "./board";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute

export const metadata = pageMeta("/guest-play", "Guest Player Opportunities | Soccer Near Me", "Find a team or find a guest player. Youth soccer guest playing opportunities in the USA and abroad.");

function shortDate(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `Posted ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

function ageGender(age?: string, gender?: string): string {
  return [age, gender].filter(Boolean).join(" ");
}

export default async function GuestPlayPage() {
  const [all, allPosts, filledThisMonth, quickPosts] = await Promise.all([
    getGuestOpportunities(),
    getGuestPosts().catch(() => []),
    getFilledThisMonth(),
    getLiveQuickPosts(3).catch(() => []),
  ]);
  // One card per OPEN event; ended and filled events (and Filled listings) leave the board.
  const eventsByListing = await getEventsByListing(all);
  const posts = allPosts.filter((p) => !p.filledAt && !hasEnded({ endsAt: p.endsAt, dates: p.eventDates }));

  const items: BoardItem[] = [];
  for (const opp of all) {
    const open = openEvents(eventsByListing.get(opp.id) || [], opp.filledAt);
    for (const ev of open) {
      const head = listingHeadline(ev.name, opp.teamName);
      const state = ev.state || opp.state;
      items.push({
        id: `opp-${opp.id}-${ev.id}`,
        kind: "team",
        // Several events: link to that event on the listing page.
        href: open.length > 1 ? `/guest-play/${opp.slug}#event-${ev.id}` : `/guest-play/${opp.slug}`,
        // Heading = event name (or team name); one line under it: team · age · location.
        title: head.title,
        meta: metaLine([head.subtitle, eventAgeGender(ev), eventLocation(ev, { city: opp.city, state: opp.state }, true)]),
        ageGroup: ev.ageGroups[0] || "",
        ageGroups: ev.ageGroups,
        gender: ev.gender || "",
        location: [ev.city || (ev.state ? "" : opp.city), state, opp.country].filter(Boolean).join(", "),
        region: normalizeState(state) || state || "",
        position: ev.positions || "",
        sortKey: (opp.featured ? "1" : "0") + (opp.createdAt ? new Date(opp.createdAt).toISOString() : "") + String(99 - open.indexOf(ev)).padStart(2, "0"),
        follow: { listingId: opp.id, name: opp.teamName, href: `/guest-play/${opp.slug}#follow` },
      });
    }
  }
  for (const post of posts) {
    const kind = post.category === TEAM_SEEKING_PLAYERS ? "team" : post.category === PLAYER_SEEKING_TEAM ? "player" : null;
    if (!kind) continue; // older forum categories are not listed on the board (individual post pages still open)
    const structured = kind === "team"
      ? metaLine([listingHeadline(post.eventName, post.title).subtitle, ageGender(post.ageGroup, post.gender), post.location])
      : metaLine([ageGender(post.ageGroup, post.gender), post.level, post.location, post.eventName]);
    items.push({
      id: `post-${post.id}`,
      kind,
      href: `/guest-play/posts/${post.slug}`,
      title: kind === "team" ? listingHeadline(post.eventName, post.title).title : post.title,
      meta: structured || shortDate(post.createdAt),
      ageGroup: post.ageGroup || "",
      gender: post.gender || "",
      location: post.location || "",
      region: locationRegion(post.location),
      position: post.position || "",
      sortKey: (post.isPinned ? "1" : "0") + new Date(post.createdAt).toISOString(),
    });
  }
  items.sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));

  return (
    <MgpPage width="wide">
      <section className="text-center pt-2 pb-8 sm:pb-10">
        <h1 className="text-4xl sm:text-[56px] font-extrabold tracking-tight text-primary leading-tight">
          Find a team. Find a guest player.
        </h1>
        <p className="mt-3 text-lg sm:text-2xl text-primary">Youth soccer guest playing opportunities in the USA and abroad.</p>
        <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-7">
          <a href="?view=teams#listings" className="sm:w-[324px] rounded-lg bg-accent px-6 py-4 text-xl font-bold text-white hover:bg-accent-hover transition-colors">Find a team</a>
          <a href="?view=players#listings" className="sm:w-[324px] rounded-lg border-2 border-primary px-6 py-[14px] text-xl font-bold text-primary hover:bg-primary hover:text-white transition-colors">Find guest players</a>
        </div>
        {filledThisMonth > 0 && (
          <p className="mt-5 text-[17px] font-bold text-primary">
            {filledThisMonth === 1 ? "1 guest spot filled this month" : `${filledThisMonth} guest spots filled this month`}
          </p>
        )}
      </section>
      {quickPosts.length > 0 && (
        <section aria-labelledby="qp-teaser" className="mb-12">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="qp-teaser" className="text-[28px] sm:text-[32px] font-bold text-primary">Quick Posts</h2>
              <div aria-hidden="true" className="mt-3 h-1 w-[60px] rounded bg-accent" />
            </div>
            <a href="/quick-posts" className="text-[15px] sm:text-[17px] font-bold text-accent hover:underline whitespace-nowrap">See all Quick Posts</a>
          </div>
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
            {quickPosts.map((p) => <QuickPostCard key={p.id} post={p} compact />)}
          </div>
          <p className="mt-4 text-[15px] text-primary">Need a player or a team fast? <a href="/quick-posts/new" className="font-bold text-accent hover:underline">Write a Quick Post</a></p>
        </section>
      )}
      <Suspense>
        <CommunityBoard items={items} />
      </Suspense>
      <div className="mt-12">
        <Suspense fallback={null}><AlertSignup /></Suspense>
      </div>
    </MgpPage>
  );
}
