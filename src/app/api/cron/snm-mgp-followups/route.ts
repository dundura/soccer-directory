import { NextResponse } from "next/server";
import { EVERGREEN_PER_RUN, resetHeroCache } from "@/lib/best-fit/followups";
import { suggestEmail } from "@/lib/best-fit/email-typo";
import { addSeriesToEvergreen, nextSeriesEmail, sendSeriesEmail, seriesCandidates, seriesEvergreenDue } from "@/lib/snm-mgp-followups";

export const dynamic = "force-dynamic";

// Follow-ups after the Soccer Near Me + MyGuestPlayers sign-up emails (E04, Neil approved 2026-12-25).
// Parents: day 2, 5, 9, 14, 21, then Evergreen. Clubs/coaches: day 3, 7, 14. Daily at 15:15 UTC, after the
// best-fit cron, so the Evergreen signups of the two crons don't hit AST-back's 3-per-10-minutes limit together.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  resetHeroCache();
  const rows = await seriesCandidates();
  const now = Date.now();
  let sent = 0, skipped = 0, failed = 0, evergreen = 0, evergreenFailed = 0;
  const byStep: Record<string, number> = {};
  for (const r of rows) {
    if (suggestEmail(r.email)) { skipped++; continue; }
    const f = nextSeriesEmail(r, now);
    if (f) {
      try {
        if ((await sendSeriesEmail(r, f)) === "sent") { sent++; const k = `${r.audience}-${f.step}`; byStep[k] = (byStep[k] ?? 0) + 1; } else skipped++;
      } catch (err) {
        failed++;
        console.error("[snm-mgp followups] send failed:", (err as Error).message);
      }
      continue;
    }
    if (evergreen < EVERGREEN_PER_RUN && seriesEvergreenDue(r, now)) {
      try { await addSeriesToEvergreen(r); evergreen++; }
      catch (err) { evergreenFailed++; console.error("[snm-mgp followups] evergreen add failed:", (err as Error).message); }
    }
  }
  return NextResponse.json({ candidates: rows.length, sent, byStep, skipped, failed, evergreen, evergreenFailed });
}
