import { quickPostsMeta } from "@/lib/mgp-page-meta";
export { default } from "../../quick-posts/page";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute
export const metadata = quickPostsMeta("mgp");
