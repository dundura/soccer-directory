import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getCamps } from "@/lib/db";
import { CampFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/camps", "Soccer Camps & Clinics | Soccer Near Me", "Find youth soccer camps, clinics, ID camps and college showcases near you. Compare dates, ages and prices, then register.");

export default async function CampsPage() {
  const camps = await getCamps();
  return <Suspense><CampFilters camps={camps} /></Suspense>;
}
