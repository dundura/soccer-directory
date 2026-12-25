import { NextResponse } from "next/server";
import { GUEST_GUIDE } from "@/lib/mgp-guide/guides";
import { runGuideCron } from "@/lib/mgp-guide/cron";

export const dynamic = "force-dynamic";

// MyGuestPlayers guest play guide emails 2-7 (day 2, 5, 9, 14, 21, 28; email 1 goes at sign-up), then the AST Evergreen
// newsletter. Daily at 15:30 UTC, after the best-fit (15:00) and SNM/MGP (15:15) crons, so the crons'
// Evergreen sign-ups don't hit AST-back's 3-per-10-minutes limit together. The club guide runs at 15:45.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await runGuideCron(GUEST_GUIDE));
}
