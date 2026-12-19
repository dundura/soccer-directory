"use client";
// Listing cards with a "Show more" button (Tryouts). Like the old paged list, the first page is in
// the server HTML and the rest render when the button is pressed.
import { useState } from "react";
import type { BoardItem } from "@/app/guest-play/board";
import { MgpListingCard } from "./mgp-cards";

export function MgpCardGrid({ items, pageSize = 12 }: { items: BoardItem[]; pageSize?: number }) {
  const [n, setN] = useState(pageSize);
  return (
    <>
      <ul className="mg-cards">
        {items.map((i, idx) => (idx < n ? <MgpListingCard key={i.id} item={i} /> : null))}
      </ul>
      {items.length > n && (
        <div className="mg-more"><button type="button" className="mg-btn mg-secondary" onClick={() => setN((x) => x + pageSize)}>Show more</button></div>
      )}
    </>
  );
}
