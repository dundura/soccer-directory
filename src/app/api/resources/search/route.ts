import { NextResponse } from "next/server";
import { getResourceEntries } from "@/lib/resources-search-index";
import { MAX_QUERY, searchResources } from "@/lib/resources-search";

// GET /api/resources/search?q=  (Neil 2026-12-25): searches inside the Resources pages for the
// myguestplayers.com/resources hub search box. Approved/public listings only; read-only.
// Same query -> same answer, so the CDN keeps each answer for 5 minutes.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") || "").slice(0, MAX_QUERY);
  const results = q.trim().length >= 2 ? searchResources(await getResourceEntries(), q) : [];
  return NextResponse.json({ results }, {
    headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
