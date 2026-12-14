import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getApprovedClubReviews } from "@/lib/db";
import { ClubReviewFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/club-reviews", "Soccer Club Reviews | Soccer Near Me", "Read honest reviews of youth soccer clubs from parents, players, and coaches. Rate clubs on price, quality, and coaching.");

export default async function ClubReviewsPage() {
  const reviews = await getApprovedClubReviews();
  return <Suspense><ClubReviewFilters reviews={reviews} /></Suspense>;
}
