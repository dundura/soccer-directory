// Quick Posts are on the board now (Neil 2026-12-25): the list page 301s to Find opportunities
// (next.config.ts redirects); this is the fallback if that rule is ever skipped.
import { permanentRedirect } from "next/navigation";

export default function QuickPostsPage() {
  permanentRedirect("/browse?tab=teams");
}
