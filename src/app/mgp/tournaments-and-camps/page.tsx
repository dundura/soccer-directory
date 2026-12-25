// myguestplayers.com/tournaments-and-camps: the "Tournaments & Camps" menu hub (Neil 2026-12-25, top 3 and more). Links: src/lib/mgp-nav.ts.
import { MgpHubPage, mgpHubMetadata } from "@/components/mgp/mgp-hub";

export const metadata = mgpHubMetadata("/tournaments-and-camps");

export default function HubPage() {
  return <MgpHubPage href="/tournaments-and-camps" />;
}
