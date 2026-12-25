// One daily run of a guide's sequence (shared by /api/cron/mgp-guide-sequence and /api/cron/mgp-club-guide-sequence):
// the next email for everyone due, skips (the guest guide's January 31 rule), then the Evergreen hand-off.
import { EVERGREEN_PER_RUN } from "@/lib/best-fit/followups";
import { suggestEmail } from "@/lib/best-fit/email-typo";
import type { GuideDef } from "./guides";
import { guideEvergreenDue, nextGuideAction } from "./sequence";
import { addGuideLeadToEvergreen, guideCandidates, sendGuideStep, skipGuideStep } from "./store";

export async function runGuideCron(def: GuideDef) {
  const rows = await guideCandidates(def);
  const now = Date.now();
  let sent = 0, skipped = 0, failed = 0, deadlineSkips = 0, evergreen = 0, evergreenAlready = 0, evergreenFailed = 0;
  const byStep: Record<string, number> = {};
  for (const r of rows) {
    if (suggestEmail(r.email)) { skipped++; continue; }
    const a = nextGuideAction(r, now, def);
    if (a?.kind === "skip") {
      if (await skipGuideStep(r, a.email.step, a.reason).catch((e) => { console.error("[mgp-guide] skip failed:", (e as Error).message); return false; })) deadlineSkips++;
      continue;
    }
    if (a?.kind === "send") {
      try {
        if ((await sendGuideStep(r, a.email.step, def.lastStep, undefined, def)) === "sent") { sent++; byStep[a.email.step] = (byStep[a.email.step] ?? 0) + 1; } else skipped++;
      } catch (err) {
        failed++;
        console.error(`[mgp-guide] ${def.id} send failed:`, (err as Error).message);
      }
      continue;
    }
    if (evergreen < EVERGREEN_PER_RUN && guideEvergreenDue(r, now, def)) {
      try {
        if ((await addGuideLeadToEvergreen(r, fetch, def)) === "added") evergreen++; else evergreenAlready++;
      } catch (err) { evergreenFailed++; console.error(`[mgp-guide] ${def.id} evergreen add failed:`, (err as Error).message); }
    }
  }
  return { candidates: rows.length, sent, byStep, skipped, deadlineSkips, failed, evergreen, evergreenAlready, evergreenFailed };
}
