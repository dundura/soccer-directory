import { NextResponse } from "next/server";
import { EVERGREEN_PER_RUN } from "@/lib/best-fit/followups";
import { suggestEmail } from "@/lib/best-fit/email-typo";
import { GUIDE_LAST_STEP, guideEvergreenDue, nextGuideAction } from "@/lib/mgp-guide/sequence";
import { addGuideLeadToEvergreen, guideCandidates, sendGuideStep, skipGuideStep } from "@/lib/mgp-guide/store";

export const dynamic = "force-dynamic";

// MyGuestPlayers guide emails 2-7 (day 2, 5, 9, 14, 21, 28; email 1 goes at sign-up), then the AST Evergreen
// newsletter. Daily at 15:30 UTC, after the best-fit (15:00) and SNM/MGP (15:15) crons, so the three crons'
// Evergreen sign-ups don't hit AST-back's 3-per-10-minutes limit together.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rows = await guideCandidates();
  const now = Date.now();
  let sent = 0, skipped = 0, failed = 0, deadlineSkips = 0, evergreen = 0, evergreenAlready = 0, evergreenFailed = 0;
  const byStep: Record<string, number> = {};
  for (const r of rows) {
    if (suggestEmail(r.email)) { skipped++; continue; }
    const a = nextGuideAction(r, now);
    if (a?.kind === "skip") {
      if (await skipGuideStep(r, a.email.step, a.reason).catch((e) => { console.error("[mgp-guide] skip failed:", (e as Error).message); return false; })) deadlineSkips++;
      continue;
    }
    if (a?.kind === "send") {
      try {
        if ((await sendGuideStep(r, a.email.step, GUIDE_LAST_STEP)) === "sent") { sent++; byStep[a.email.step] = (byStep[a.email.step] ?? 0) + 1; } else skipped++;
      } catch (err) {
        failed++;
        console.error("[mgp-guide] send failed:", (err as Error).message);
      }
      continue;
    }
    if (evergreen < EVERGREEN_PER_RUN && guideEvergreenDue(r, now)) {
      try {
        if ((await addGuideLeadToEvergreen(r)) === "added") evergreen++; else evergreenAlready++;
      } catch (err) { evergreenFailed++; console.error("[mgp-guide] evergreen add failed:", (err as Error).message); }
    }
  }
  return NextResponse.json({ candidates: rows.length, sent, byStep, skipped, deadlineSkips, failed, evergreen, evergreenAlready, evergreenFailed });
}
