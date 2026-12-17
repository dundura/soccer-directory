// Quick Posts are now just listings, so Browse shows them (Neil 2026-12-17).
import { redirect } from "next/navigation";

export default function QuickPostsPage() {
  redirect("/browse?tab=all");
}
