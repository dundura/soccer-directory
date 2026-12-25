import { NextResponse } from "next/server";
import { EVERGREEN_PER_RUN, addToEvergreen, evergreenDue, followupCandidates, nextFollowup, resetHeroCache, sendFollowup } from "@/lib/best-fit/followups";
import { suggestEmail } from "@/lib/best-fit/email-typo";

export const dynamic = "force-dynamic";

// Follow-up emails after the best-fit list (Neil approved 2026-12-25): day 2, 5, 9, 14 and 21,
// then the person joins the Anytime Soccer Training Evergreen newsletter. Runs daily at 10 AM ET.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  resetHeroCache();
  const rows = await followupCandidates();
  const now = Date.now();
  let sent = 0, skipped = 0, failed = 0, evergreen = 0, evergreenFailed = 0;
  const byStep: Record<number, number> = {};
  for (const r of rows) {
    if (suggestEmail(r.email)) { skipped++; continue; }
    const f = nextFollowup(r, now);
    if (f) {
      try {
        if ((await sendFollowup(r, f)) === "sent") { sent++; byStep[f.step] = (byStep[f.step] ?? 0) + 1; } else skipped++;
      } catch (err) {
        failed++;
        console.error("[best-fit followups] send failed:", (err as Error).message);
      }
      continue;
    }
    if (evergreen < EVERGREEN_PER_RUN && evergreenDue(r, now)) {
      try { await addToEvergreen(r); evergreen++; }
      catch (err) { evergreenFailed++; console.error("[best-fit followups] evergreen add failed:", (err as Error).message); }
    }
  }
  return NextResponse.json({ candidates: rows.length, sent, byStep, skipped, failed, evergreen, evergreenFailed });
}
