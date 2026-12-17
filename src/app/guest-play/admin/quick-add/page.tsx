// Admin only: "Add listing for someone". The form checks the role; the API enforces it.
import type { Metadata } from "next";
import { QuickAddClient } from "./quick-add-client";

export const metadata: Metadata = { title: "Add listing for someone | MyGuestPlayers", robots: { index: false, follow: false } };

export default function QuickAddPage() {
  return <QuickAddClient />;
}
