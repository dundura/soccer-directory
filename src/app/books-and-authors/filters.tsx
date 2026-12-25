"use client";

import { SoccerBook } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";
import { usefulFilters } from "@/components/snm/filter-toolbar";

// On the shared directory template since 2026-12-25 (search, filters in the address bar, count, Reset).
export function SoccerBookFilters({ soccerbooks }: { soccerbooks: SoccerBook[] }) {
  const items = soccerbooks.map((b) => dirItem(b, {
    path: "books-and-authors", kind: "Book", icon: "book-open",
    facts: [b.category, b.author ? `by ${b.author}` : "", b.price],
    values: { category: b.category, state: b.state },
    extraText: [b.author, b.category],
    searchDescription: true,
  }));
  const filters: FilterDef[] = usefulFilters([
    { key: "category", label: "Topic", allLabel: "All topics", options: uniq(soccerbooks.map((b) => b.category)) },
    { key: "state", label: "State", allLabel: "All states", options: uniq(soccerbooks.map((b) => b.state)) },
  ]);
  return (
    <DirectoryView
      title="Soccer books & authors"
      intro="Discover soccer books and authors."
      items={items}
      filters={filters}
      noun="book"
      nounPlural="books"
      searchPlaceholder="Search by title or author"
    />
  );
}
