import { quickPostsMeta } from "@/lib/mgp-page-meta";
export { default } from "../../quick-posts/page";

export const revalidate = 300;
export const metadata = quickPostsMeta("mgp");
