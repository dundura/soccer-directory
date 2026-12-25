import { NextResponse } from "next/server";
import { CLUB_GUIDE } from "@/lib/mgp-guide/guides";
import { runGuideCron } from "@/lib/mgp-guide/cron";

export const dynamic = "force-dynamic";

// "Find Your Club" guide emails 2-6 (day 2, 5, 9, 14, 21; email 1 goes at sign-up), then the AST Evergreen newsletter.
// Daily at 15:45 UTC (10:45 ET), after the best-fit (15:00), SNM/MGP (15:15) and guest guide (15:30) crons, so the
// Evergreen sign-ups don't hit AST-back's 3-per-10-minutes limit together.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await runGuideCron(CLUB_GUIDE));
}
