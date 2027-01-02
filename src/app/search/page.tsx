import { Suspense } from "react";
import { searchAllListings, type SiteSearchResult } from "@/lib/db";
import { getMgpArticles } from "@/lib/mgp-blog-posts";
import { SearchResults } from "./results";
import type { Metadata } from "next";

export const revalidate = 0;

type Props = { searchParams: Promise<{ q?: string; search?: string; type?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q, search } = await searchParams;
  const query = (q || search || "").trim();
  return {
    title: query ? `Search: ${query} | MyGuestPlayers` : "Search | MyGuestPlayers",
    description: query
      ? `Listings matching "${query}" across clubs, teams, trainers, camps, tournaments and more.`
      : "Search MyGuestPlayers: guest play, clubs, teams, tournaments, trainers, articles and more.",
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ searchParams }: Props) {
  const { q, search, type } = await searchParams;
  // `search` is accepted too so links built for the category pages keep working
  const query = (q || search || "").trim();
  const listings = query ? await searchAllListings(query) : [];
  // Articles that live in files instead of the database.
  const ql = query.toLowerCase();
  const seen = new Set(listings.filter((r) => r.type === "article").map((r) => r.href));
  const articles: SiteSearchResult[] = query.length < 2 ? [] : getMgpArticles()
    .filter((a) => `${a.title} ${a.excerpt}`.toLowerCase().includes(ql) && !seen.has(`/blog/${a.slug}`))
    .map((a) => ({ id: a.slug, type: "article", typeLabel: "Articles", name: a.title, href: `/blog/${a.slug}`, city: "", state: "", description: a.excerpt, image: null, featured: false }));
  const results = [...listings, ...articles];

  return (
    <Suspense>
      <SearchResults query={query} results={results} initialType={type || ""} />
    </Suspense>
  );
}
