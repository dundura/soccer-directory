import { NextResponse } from "next/server";
import { MigrationPendingError } from "@/lib/mgp-engagement";
import { bestFit } from "@/lib/best-fit/match";
import { FROM_RE, parseAnswers } from "@/lib/best-fit/shared";
import { burstLimited, ipHash, overLimit, saveRequest, sendConfirm, validEmail } from "@/lib/best-fit/requests";
import { signToken } from "@/lib/best-fit/token";
import { suggestEmail } from "@/lib/best-fit/email-typo";
import { saveEmailLead } from "@/lib/db";

// "Get all 10 by email" (Neil 2026-12-24): saves the request and sends the confirm email (double opt-in).
// The list itself goes out from /best-fit/confirm. Returns a resend handle for the check-inbox screen.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad request" }, { status: 400 });
    if (body.website) return NextResponse.json({ ok: true, rid: "" }); // honeypot
    const ip = ipHash((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local");

    const email = String(body.email ?? "").trim().toLowerCase();
    const first = String(body.first ?? "").trim().replace(/[<>\r\n]/g, "").slice(0, 40);
    if (!validEmail(email)) {
      const fix = suggestEmail(email);
      return NextResponse.json({ error: fix ? `Did you mean ${fix}?` : "Please enter a valid email.", suggest: fix ?? undefined }, { status: 400 });
    }
    // Save every valid email first (Neil 2026-12-24: "it needs to save emails"), before any check below can stop the request.
    // Same lead list as the club search (email_leads), tagged with its own source.
    if (process.env.BEST_FIT_DRY_RUN !== "1") {
      const page = typeof body.from === "string" && FROM_RE.test(body.from) ? body.from : `/best-fit?guide=${encodeURIComponent(String(body.guide ?? "").slice(0, 40))}`;
      await saveEmailLead(email, "best-fit", page, ip).catch((err) => console.error("[best-fit] email_leads save failed", err));
    }
    if (email !== "neil@anytime-soccer.com" && burstLimited(`s:${ip}`, 5, 10 * 60_000)) return NextResponse.json({ error: "Too many requests. Try again in a few minutes." }, { status: 429 });
    if (!first) return NextResponse.json({ error: "Please enter your first name." }, { status: 400 });
    const guide = String(body.guide ?? "");
    const answers = parseAnswers(guide, body.answers ?? {});
    if (!answers) return NextResponse.json({ error: "Please answer the questions again." }, { status: 400 });
    const result = bestFit(guide, answers);
    if (!result || result.matches.length === 0) return NextResponse.json({ error: "We couldn't find matches for that location." }, { status: 400 });
    const from = typeof body.from === "string" && FROM_RE.test(body.from) ? body.from : null;

    // Neil tests the flow many times a day: never rate-limit his own address.
    if (email !== "neil@anytime-soccer.com" && (await overLimit(email, ip))) return NextResponse.json({ error: "You've asked for a few lists already today. Check your inbox, or try again tomorrow." }, { status: 429 });
    const row = await saveRequest({ email, first_name: first, guide: result.guide, from_slug: from, answers, matches: result.matches, notes: result.notes }, ip);
    // A failed send must not lose the request: the row is saved, and the check-inbox screen's "Resend" retries.
    try {
      await sendConfirm(row);
    } catch (err) {
      console.error("[best-fit] confirm email failed", err);
    }
    return NextResponse.json({ ok: true, rid: signToken("r", row.id) });
  } catch (err) {
    if (err instanceof MigrationPendingError) return NextResponse.json({ error: "Email lists are not switched on yet. Your top 3 are above." }, { status: 503 });
    console.error("[best-fit] submit failed", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
