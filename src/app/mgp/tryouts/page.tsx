// myguestplayers.com/tryouts: clubs and teams offering permanent roster spots (Neil 2026-12-17).
// Lists the approved tryout listings from Soccer Near Me in the MyGuestPlayers look.
import type { Metadata } from "next";
import { getGuestOpportunities, getGuestPosts, getTryouts } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { isPastTryout, tryoutCard } from "@/lib/mgp-tryouts";
import { MgpPage, SNM_POST_TRYOUT_URL } from "@/components/mgp/mgp-ui";
import type { BoardItem } from "@/app/guest-play/board";
import { MgpBanner, MgpEmpty } from "@/components/mgp/mgp-cards";
import { MgpCardGrid } from "@/components/mgp/mgp-card-grid";
import { MgpIcon } from "@/components/mgp/mgp-icon";
import { FindTeamTabs } from "@/components/mgp/find-team-tabs";
import { dedupeByTitle, snmEventCards } from "@/lib/shared-listings";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Tryouts | MyGuestPlayers" },
  description: "Youth soccer clubs and teams holding tryouts for permanent roster spots.",
  alternates: { canonical: "https://myguestplayers.com/find-a-team?type=tryouts" },
};

export default async function MgpTryoutsPage() {
  const [tryouts, opps, posts, snmEvents] = await Promise.all([getTryouts().catch(() => []), getGuestOpportunities(), getGuestPosts().catch(() => []), snmEventCards("tryouts")]);
  // Tryout events and team posts marked "We offer tryouts" come first.
  const mgpTryouts = await buildBoardItems(opps, posts, [], { tryouts: true });
  // Upcoming first, then a "Previous tryouts" section (Neil 2026-12-17). Cards open the MyGuestPlayers tryout page.
  const isPast = isPastTryout;
  const toItem = tryoutCard;
  // Plus club/team tryout events posted on Soccer Near Me (one card per title).
  const base: BoardItem[] = [...mgpTryouts, ...tryouts.filter((t) => !isPast(t)).map(toItem)];
  const key = (i: BoardItem) => `${i.title} ${i.region}`;
  const items: BoardItem[] = [...base, ...dedupeByTitle(snmEvents, key, base.map(key))];
  const previous: BoardItem[] = tryouts.filter(isPast).map((t) => ({ ...toItem(t), past: true }));
  return (
    <MgpPage bare>
      <MgpBanner variant="try" title="Soccer tryouts" text="Clubs and teams offering permanent roster spots. Holding tryouts? Post them on Soccer Near Me and they show here too."
        action={<a className="mg-btn mg-secondary" href={SNM_POST_TRYOUT_URL}>Post a tryout <MgpIcon name="external-link" size={16} /></a>} />
      <FindTeamTabs current="tryouts" />
      <div className="mg-wrap mg-page mg-dir">
        <nav className="mg-seg" aria-label="Tryouts">
          <a href="#upcoming" aria-current="page">Upcoming</a>
          {previous.length > 0 && <a href="#previous">Previous</a>}
        </nav>
        <section id="upcoming" aria-labelledby="t-up" style={{ scrollMarginTop: 20 }}>
          <div className="mg-listbar"><h2 id="t-up">{items.length} upcoming {items.length === 1 ? "tryout" : "tryouts"}</h2></div>
          {items.length ? <MgpCardGrid items={items} /> : <MgpEmpty title="No upcoming tryouts right now" text="Check back soon, or browse guest play openings." href="/browse?tab=teams" cta="Browse team openings" icon="flag" />}
        </section>
        {previous.length > 0 && (
          <section id="previous" aria-labelledby="t-prev" style={{ marginTop: 54, scrollMarginTop: 20 }}>
            <div className="mg-listbar"><h2 id="t-prev">Previous tryouts</h2></div>
            <MgpCardGrid items={previous} pageSize={6} />
          </section>
        )}
      </div>
    </MgpPage>
  );
}
