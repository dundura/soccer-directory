// myguestplayers.com/guest-play : same board as the root; canonical is the root.
import { mgpHomeMeta } from "@/lib/mgp-page-meta";
export { default } from "../../guest-play/page";

export const revalidate = 3600;
export const metadata = mgpHomeMeta();
