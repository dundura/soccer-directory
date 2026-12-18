import { pageMeta } from "@/lib/og";
import { GuestPlayHome } from "./guest-play-home";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute

export const metadata = pageMeta("/guest-play", "Guest Player Opportunities | Soccer Near Me", "Find a team or find a guest player. Guest player spots for youth tournaments, showcases and trips.");

export default function GuestPlayPage() {
  return <GuestPlayHome />;
}
