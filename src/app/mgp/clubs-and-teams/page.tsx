// myguestplayers.com/clubs-and-teams: the "Teams" menu hub (Neil 2026-12-25, top 3 and more). Links: src/lib/mgp-nav.ts.
import { MgpHubPage, mgpHubMetadata } from "@/components/mgp/mgp-hub";

export const metadata = mgpHubMetadata("/clubs-and-teams");

export default function HubPage() {
  return <MgpHubPage href="/clubs-and-teams" />;
}
