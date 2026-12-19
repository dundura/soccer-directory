import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getSoccerBooks } from "@/lib/db";
import { SoccerBookFilters } from "./filters";
import type { Metadata } from "next";
import { getDirectoryServiceItems } from "@/lib/directory-events";
import { OrgOffersStrip } from "@/components/snm/offers/org-offers-strip";

export const revalidate = 3600;

export const metadata = pageMeta("/books-and-authors", "Books & Authors | Soccer Near Me", "Discover soccer books from coaches, parents, and players. Strategy, development, coaching guides, and more.");

export default async function BooksPage() {
  const books = await getSoccerBooks();
  const extra = await getDirectoryServiceItems("books-and-authors");
  return <><Suspense><SoccerBookFilters soccerbooks={books} /></Suspense><OrgOffersStrip items={extra} /></>;
}
