// myguestplayers.com/ : the guest-play board, plus the intro/FAQ and structured data (Neil, 2026-12-17).
import { mgpHomeMeta } from "@/lib/mgp-page-meta";
import { GuestPlayHome } from "../guest-play/guest-play-home";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute
export const metadata = mgpHomeMeta();

export default function MgpHomePage() {
  return <GuestPlayHome mgp />;
}
