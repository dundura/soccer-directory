import { NextResponse } from "next/server";
import { burstLimited, ipHash, validEmail } from "@/lib/best-fit/requests";
import { suggestEmail } from "@/lib/best-fit/email-typo";
import { US_STATES } from "@/lib/best-fit/shared";
import { saveEmailLead } from "@/lib/db";
import { GUEST_GUIDE, guideById } from "@/lib/mgp-guide/guides";
import { cleanStateSlug } from "@/lib/mgp-guide/club/sequence";
import { enrollGuideLead, recordPopupEvent } from "@/lib/mgp-guide/store";

// "Get the free guide" sign-up for every MyGuestPlayers guide (src/lib/mgp-guide/guides.ts; body.guide, the guest play
// guide when missing): saves the lead once per address per guide, sends email 1 (the PDF link) at once and starts the
// guide's sequence. A repeat sign-up is not enrolled again. The club guide also takes an optional state (email 3).
const PATH_RE = /^\/[\w\-/.]{0,200}$/;
const STATE_NAMES = US_STATES.map(([, n]) => n);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad request" }, { status: 400 });
    if (body.website) return NextResponse.json({ ok: true }); // honeypot
    const def = body.guide == null ? GUEST_GUIDE : guideById(body.guide);
    if (!def) return NextResponse.json({ error: "Bad request" }, { status: 400 });
    const ip = ipHash((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local");
    const email = String(body.email ?? "").trim().toLowerCase();
    const first = String(body.first ?? "").trim().replace(/[<>\r\n{}]/g, "").slice(0, 40);
    if (!validEmail(email)) {
      const fix = suggestEmail(email);
      return NextResponse.json({ error: fix ? `Did you mean ${fix}?` : "Please enter a valid email.", suggest: fix ?? undefined }, { status: 400 });
    }
    const page = typeof body.path === "string" && PATH_RE.test(body.path) ? body.path : null;
    const state = def.id === "find-your-club" ? cleanStateSlug(body.state, STATE_NAMES) : null;
    const popup = body.via === "card" ? def.popups.card : def.popups.popup;
    await saveEmailLead(email, def.leadSource, page ?? "", ip).catch((err) => console.error("[mgp-guide] email_leads save failed", err));
    if (email !== "neil@anytime-soccer.com" && burstLimited(`g:${ip}`, 5, 10 * 60_000)) return NextResponse.json({ error: "Too many requests. Try again in a few minutes." }, { status: 429 });
    const result = await enrollGuideLead({ email, first, page, source: popup, ipHash: ip, state }, undefined, def);
    await recordPopupEvent(popup, "signup", page).catch(() => {});
    return NextResponse.json({ ok: true, enrolled: result === "new" });
  } catch (err) {
    console.error("[mgp-guide] sign-up failed", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
