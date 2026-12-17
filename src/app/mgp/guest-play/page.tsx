// myguestplayers.com/guest-play : same board as the root; canonical is the root.
import { mgpHomeMeta } from "@/lib/mgp-page-meta";
export { default } from "../../guest-play/page";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute
export const metadata = mgpHomeMeta();
