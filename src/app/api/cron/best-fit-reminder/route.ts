import { NextResponse } from "next/server";
import { dueReminders, markReminded, sendConfirmReminder } from "@/lib/best-fit/requests";
import { suggestEmail } from "@/lib/best-fit/email-typo";

export const dynamic = "force-dynamic";

// One reminder, about a day later, to people who used Find my best fit but never
// tapped Confirm (Neil, 2026-12-25: "yes add the reminder"). Runs daily at 10 AM ET.
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const due = await dueReminders();
  let sent = 0, skipped = 0, failed = 0;
  for (const r of due) {
    // A typo'd domain (hotmail.comj) bounces; mark it so it isn't retried.
    if (suggestEmail(r.email)) { await markReminded(r.email); skipped++; continue; }
    try {
      await sendConfirmReminder(r);
      await markReminded(r.email);
      sent++;
    } catch (err) {
      failed++;
      console.error("[best-fit reminder] send failed:", (err as Error).message);
    }
  }
  return NextResponse.json({ due: due.length, sent, skipped, failed });
}
