// myguestplayers.com/find-a-team?type=guest-play (Neil 2026-12-22): guest play openings from both sites.
// Full filters (state, age, position, trips) stay on /browse?tab=teams.
import type { Metadata } from "next";
import { guestPlayTeamItems } from "@/lib/find-team";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MgpBanner, MgpEmpty } from "@/components/mgp/mgp-cards";
import { MgpCardGrid } from "@/components/mgp/mgp-card-grid";
import { MgpIcon } from "@/components/mgp/mgp-icon";
import { FindTeamTabs } from "@/components/mgp/find-team-tabs";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Guest Play Opportunities | MyGuestPlayers" },
  description: "Teams looking for guest players for tournaments, showcases and trips.",
  alternates: { canonical: "https://myguestplayers.com/find-a-team?type=guest-play" },
};

export default async function MgpFindTeamGuestPage() {
  const items = await guestPlayTeamItems().catch(() => []);
  return (
    <MgpPage bare>
      <MgpBanner title="Find a team" text="Teams looking for guest players for tournaments, showcases and trips."
        action={<a className="mg-btn mg-secondary" href="/guest-play/posts/new"><MgpIcon name="plus" size={18} />Post a listing</a>} />
      <FindTeamTabs current="guest-play" />
      <div className="mg-wrap mg-page mg-dir">
        <div className="mg-listbar">
          <h2>{items.length} guest play {items.length === 1 ? "opening" : "openings"}</h2>
          <a href="/browse?tab=teams" className="font-bold underline">More filters</a>
        </div>
        {items.length ? <MgpCardGrid items={items} /> : <MgpEmpty title="No openings yet" text="Need guest players? Post a listing." href="/guest-play/posts/new" cta="Post a listing" icon="users" />}
      </div>
    </MgpPage>
  );
}
