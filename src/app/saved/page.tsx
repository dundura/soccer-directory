import type { Metadata } from "next";
import { SavedList } from "./saved-list";

// Saved listings live in this browser only (localStorage), so the page is never indexed.
export const metadata: Metadata = {
  title: "Saved listings | Soccer Near Me",
  description: "Listings you saved on this device.",
  robots: { index: false, follow: true },
  alternates: { canonical: "https://www.soccer-near-me.com/saved" },
};

export default function SavedPage() {
  return (
    <div className="sn-page">
      <div className="sn-wrap sn-heading">
        <nav aria-label="Breadcrumb" className="sn-crumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <span>Saved</span></nav>
        <h1>Saved listings</h1>
        <p>Listings you save stay on this device. Nothing is shared or sent anywhere.</p>
      </div>
      <div className="sn-wrap pb-16"><SavedList /></div>
    </div>
  );
}
