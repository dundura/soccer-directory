import { pageMeta } from "@/lib/og";
import { joinParts } from "@/lib/listing-text";
import { Suspense } from "react";
import { getGuestOpportunities, getGuestPosts } from "@/lib/db";
import { MgpPage, metaLine } from "@/components/mgp/mgp-ui";
import { PLAYER_SEEKING_TEAM, TEAM_SEEKING_PLAYERS } from "@/lib/types";
import { locationRegion } from "@/lib/guest-community";
import { CommunityBoard, type BoardItem } from "./board";

export const revalidate = 3600;

export const metadata = pageMeta("/guest-play", "Guest Player Opportunities | Soccer Near Me", "Find a team or find a guest player. Youth soccer guest playing opportunities in the USA and abroad.");

function isExpired(dateStr: string): boolean {
  // Try to extract a date from common formats like "June 15-18, 2026", "March 15, 2026", "03/15/2026"
  // We look for the last date-like portion and check if it's in the past
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  // Try to find a year in the string
  const yearMatch = dateStr.match(/(\d{4})/);
  if (!yearMatch) return false;

  // Try to parse the last meaningful date component
  // For ranges like "June 15-18, 2026", we want the end date (June 18, 2026)
  const rangeMatch = dateStr.match(/(\w+)\s+\d+\s*[-–]\s*(\d+),?\s*(\d{4})/);
  if (rangeMatch) {
    const endDate = new Date(`${rangeMatch[1]} ${rangeMatch[2]}, ${rangeMatch[3]}`);
    if (!isNaN(endDate.getTime())) return endDate < now;
  }

  // For single dates like "March 15, 2026"
  const singleMatch = dateStr.match(/(\w+\s+\d+),?\s*(\d{4})/);
  if (singleMatch) {
    const d = new Date(`${singleMatch[1]}, ${singleMatch[2]}`);
    if (!isNaN(d.getTime())) return d < now;
  }

  // For dates like "03/15/2026" or "2026-03-15"
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) return parsed < now;

  return false;
}

function shortDate(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `Posted ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

function ageGender(age?: string, gender?: string): string {
  return [age, gender].filter(Boolean).join(" ");
}

export default async function GuestPlayPage() {
  const [all, posts] = await Promise.all([
    getGuestOpportunities(),
    getGuestPosts().catch(() => []),
  ]);
  // Filter out expired opportunities
  const guestOpportunities = all.filter((opp) => !isExpired(opp.dates));

  const items: BoardItem[] = [];
  for (const opp of guestOpportunities) {
    items.push({
      id: `opp-${opp.id}`,
      kind: "team",
      href: `/guest-play/${opp.slug}`,
      title: opp.tagline?.trim() || joinParts([opp.teamName, opp.tournament], ": "),
      meta: metaLine([ageGender(opp.ageGroup, opp.gender), [opp.city, opp.state].filter(Boolean).join(", "), opp.dates]),
      ageGroup: opp.ageGroup || "",
      gender: opp.gender || "",
      location: [opp.city, opp.state, opp.country].filter(Boolean).join(", "),
      region: opp.state || "",
      position: opp.positionsNeeded || "",
      sortKey: (opp.featured ? "1" : "0") + (opp.createdAt ? new Date(opp.createdAt).toISOString() : ""),
    });
  }
  for (const post of posts) {
    const kind = post.category === TEAM_SEEKING_PLAYERS ? "team" : post.category === PLAYER_SEEKING_TEAM ? "player" : null;
    if (!kind) continue; // older forum categories are not listed on the board (individual post pages still open)
    const structured = metaLine([
      ageGender(post.ageGroup, post.gender),
      kind === "player" ? post.level : undefined,
      post.location,
      kind === "team" ? post.eventDates || post.eventName : post.eventName,
    ]);
    items.push({
      id: `post-${post.id}`,
      kind,
      href: `/guest-play/posts/${post.slug}`,
      title: post.title,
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
      </section>
      <Suspense>
        <CommunityBoard items={items} />
      </Suspense>
    </MgpPage>
  );
}
