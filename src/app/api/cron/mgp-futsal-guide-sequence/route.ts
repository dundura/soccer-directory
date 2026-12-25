import { NextResponse } from "next/server";
import { FUTSAL_GUIDE } from "@/lib/mgp-guide/guides";
import { runGuideCron } from "@/lib/mgp-guide/cron";

export const dynamic = "force-dynamic";

// "Top Youth Futsal Clubs in the U.S." guide emails 2-6 (day 2, 5, 9, 14, 21; email 1 goes at sign-up), then the AST
// Evergreen newsletter. Daily at 16:00 UTC (11:00 ET), after the best-fit (15:00), SNM/MGP (15:15), guest guide (15:30)
// and club guide (15:45) crons, so the Evergreen sign-ups don't hit AST-back's 3-per-10-minutes limit together.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await runGuideCron(FUTSAL_GUIDE));
}
