// myguestplayers.com/ : the guest-play board.
import { mgpHomeMeta } from "@/lib/mgp-page-meta";
export { default } from "../guest-play/page";

export const revalidate = 3600;
export const metadata = mgpHomeMeta();
