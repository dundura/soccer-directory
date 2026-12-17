import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { searchTeamsForListing } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The listing form's team name box: the user's own Soccer Near Me teams first, then name matches (Neil 2026-12-17). */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json([]);
  const q = (new URL(req.url).searchParams.get("q") || "").slice(0, 80);
  try {
    return NextResponse.json(await searchTeamsForListing(q, session.user.id));
  } catch {
    return NextResponse.json([]);
  }
}
