import { NextResponse } from "next/server";
import { PROREL_GUIDE } from "@/lib/mgp-guide/guides";
import { runGuideCron } from "@/lib/mgp-guide/cron";

export const dynamic = "force-dynamic";

// Pro/rel ebook guide emails 2-5 (day 2, 5, 9, 14; email 1 goes at sign-up, retried here if it failed), then
// hands everyone to the AST Evergreen newsletter. Daily at 16:15 UTC, after the other guide crons, so the Evergreen
// sign-ups don't hit AST-back's 3-per-10-minutes limit together.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await runGuideCron(PROREL_GUIDE));
}
