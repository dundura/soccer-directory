// myguestplayers.com/find-a-team (Neil 2026-12-22): one "Find a team" page with filter tabs
// (All, Guest play, Tryouts, Tournaments, Futsal). ?type=guest-play|tryouts|tournaments|futsal is
// rewritten (next.config.ts) to that tab's page; no type (or ?type=all) is this combined list.
import type { Metadata } from "next";
import { allTeamItems } from "@/lib/find-team";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MgpBanner, MgpEmpty } from "@/components/mgp/mgp-cards";
import { MgpCardGrid } from "@/components/mgp/mgp-card-grid";
import { MgpIcon } from "@/components/mgp/mgp-icon";
import { FindTeamTabs } from "@/components/mgp/find-team-tabs";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Find a Team: Guest Play, Tryouts, Tournaments and Futsal | MyGuestPlayers" },
  description: "Youth soccer guest player spots, tryouts, tournaments and futsal teams in one place.",
  alternates: { canonical: "https://myguestplayers.com/find-a-team" },
};

export default async function MgpFindTeamPage() {
  const items = await allTeamItems().catch(() => []);
  return (
    <MgpPage bare>
      <MgpBanner title="Find a team" text="Guest play spots, tryouts, tournaments and futsal teams."
        action={<a className="mg-btn mg-secondary" href="/guest-play/posts/new"><MgpIcon name="plus" size={18} />Post a listing</a>} />
      <FindTeamTabs current="all" />
      <div className="mg-wrap mg-page mg-dir">
        <div className="mg-listbar"><h2>{items.length} {items.length === 1 ? "listing" : "listings"}</h2></div>
        {items.length ? <MgpCardGrid items={items} /> : <MgpEmpty title="No listings yet" text="Be the first to post one." href="/guest-play/posts/new" cta="Post a listing" icon="users" />}
      </div>
    </MgpPage>
  );
}
