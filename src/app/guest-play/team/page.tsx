// MyGuestPlayers team flow: 1 Team, 2 Event, 3 My events (Neil 2026-12-17).
import type { Metadata } from "next";
import { TeamFlow } from "@/components/mgp/team-flow";

export const metadata: Metadata = { title: "Post your team | MyGuestPlayers", robots: { index: false, follow: false } };

export default function TeamFlowPage() {
  return <TeamFlow />;
}
