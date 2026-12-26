import { NextResponse } from "next/server";
import { burstLimited, ipHash, validEmail } from "@/lib/best-fit/requests";
import { suggestEmail } from "@/lib/best-fit/email-typo";
import { US_STATES } from "@/lib/best-fit/shared";
import { saveEmailLead } from "@/lib/db";
import { GUEST_GUIDE, PROREL_GUIDE, guideById } from "@/lib/mgp-guide/guides";
import { cleanStateSlug } from "@/lib/mgp-guide/club/sequence";
import { buildGuideMail, enrollGuideLead, guideLeadId, recordPopupEvent, resendSender } from "@/lib/mgp-guide/store";
import { cleanReturnPath, confirmOrigin, wallConfirmEmail, wallConfirmUrl } from "@/lib/mgp-guide/club/wall";

// "Get the free guide" sign-up for every MyGuestPlayers guide (src/lib/mgp-guide/guides.ts; body.guide, the guest play
// guide when missing): saves the lead once per address per guide, sends email 1 (the PDF link) at once and starts the
// guide's sequence. A repeat sign-up is not enrolled again. The club guide also takes an optional state (email 3).
// The club search sign-up wall sends wall: true (club guide only): the same enrollment, plus a "Confirm my email" email
// whose link unlocks club search on that device (src/lib/mgp-guide/club/wall.ts). A repeat sign-up (a new device) gets a
// fresh confirm link and nothing else.
const PATH_RE = /^\/[\w\-/.]{0,200}$/;
const STATE_NAMES = US_STATES.map(([, n]) => n);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Bad request" }, { status: 400 });
    if (body.website) return NextResponse.json({ ok: true }); // honeypot
    // The pro/rel ebook pack's own form posts { firstName, email, source: "prorel-v7" }: same sign-up as guide "pro-rel".
    const def = body.guide == null ? (body.source === "prorel-v7" ? PROREL_GUIDE : GUEST_GUIDE) : guideById(body.guide);
    if (!def) return NextResponse.json({ error: "Bad request" }, { status: 400 });
    const ip = ipHash((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local");
    const email = String(body.email ?? "").trim().toLowerCase();
    const first = String(body.first ?? body.firstName ?? "").trim().replace(/[<>\r\n{}]/g, "").slice(0, 40);
    if (!validEmail(email)) {
      const fix = suggestEmail(email);
      return NextResponse.json({ error: fix ? `Did you mean ${fix}?` : "Please enter a valid email.", suggest: fix ?? undefined }, { status: 400 });
    }
    const page = typeof body.path === "string" && PATH_RE.test(body.path) ? body.path : null;
    const state = def.id === "find-your-club" ? cleanStateSlug(body.state, STATE_NAMES) : null;
    const popup = body.via === "card" ? def.popups.card : def.popups.popup;
    await saveEmailLead(email, def.leadSource, page ?? "", ip).catch((err) => console.error("[mgp-guide] email_leads save failed", err));
    if (email !== "neil@anytime-soccer.com" && burstLimited(`g:${ip}`, 5, 10 * 60_000)) return NextResponse.json({ error: "Too many requests. Try again in a few minutes." }, { status: 429 });
    const origin = def.id === "find-your-club" ? confirmOrigin(req.headers.get("host")) : undefined;
    const result = await enrollGuideLead({ email, first, page, source: popup, ipHash: ip, state, origin, ret: body.wall === true ? cleanReturnPath(body.ret) : undefined }, undefined, def);
    await recordPopupEvent(popup, "signup", page).catch(() => {});
    // New sign-ups: email 1 (the book) carries the confirm button. Already signed up (new device, or the link expired):
    // only a fresh confirm email; the sequence never starts twice.
    if (body.wall === true && def.id === "find-your-club" && result === "existing") {
      const id = await guideLeadId(email, def);
      if (!id) throw new Error("wall: lead missing after enrollment");
      // From a state guide page (/club-guide/<state>) they asked for the guide: send email 1 again (the guide, whose
      // Download button also confirms), not the bare confirm email (Neil 2026-12-25: "this is the wrong email").
      const fromGuidePage = !!page && page.startsWith("/club-guide/");
      try {
        if (fromGuidePage) {
          await resendSender(buildGuideMail({ id, email, first_name: first, state, origin }, 1, def));
        } else {
          const url = wallConfirmUrl(origin!, id, cleanReturnPath(body.ret));
          const m = wallConfirmEmail({ first, url });
          await resendSender({ from: def.from, to: email, replyTo: def.replyTo, subject: m.subject, html: m.html, key: "mgp-club-wall:confirm" });
        }
      } catch (err) {
        console.error("[mgp-guide] wall confirm email failed:", (err as Error).message);
        return NextResponse.json({ error: "We couldn't send the email. Please try again." }, { status: 502 });
      }
      return NextResponse.json({ ok: true, enrolled: false, confirm: true });
    }
    return NextResponse.json({ ok: true, enrolled: result === "new" });
  } catch (err) {
    console.error("[mgp-guide] sign-up failed", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
