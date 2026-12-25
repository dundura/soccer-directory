import FocusClient from "./focus-client";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Focus Tracker | MyGuestPlayers",
  description: "Track your focused work sessions.",
};

export default function FocusPage() {
  return <FocusClient />;
}
