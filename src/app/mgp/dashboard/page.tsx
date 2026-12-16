// Sign in / manage listings on myguestplayers.com, in the MyGuestPlayers frame.
// Auth cookies are host-only, so a session here is separate from soccer-near-me.com.
import DashboardClient from "../../dashboard/dashboard-client";
import { MgpPage } from "@/components/mgp/mgp-ui";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "Sign in | MyGuestPlayers" }, robots: { index: false, follow: false } };

export default function MgpDashboardPage() {
  return <MgpPage><DashboardClient /></MgpPage>;
}
