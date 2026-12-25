import DashboardClient from "./dashboard-client";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard | Manage Your Listings | MyGuestPlayers",
  description: "Create and manage your club, team, trainer, or camp listings on MyGuestPlayers.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}
