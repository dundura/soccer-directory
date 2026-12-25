import { NextResponse } from "next/server";
import { burstLimited, ipHash } from "@/lib/best-fit/requests";
import { POPUP_EVENTS, recordPopupEvent, type PopupEvent } from "@/lib/mgp-guide/store";
import { GUIDE_POPUP_IDS } from "@/lib/mgp-guide/guides";

// Popup "shown" / "closed" events for the guide popups and cards (sign-ups are recorded by the sign-up route), so sign-ups per
// popup can be compared later: SELECT popup, event, count(*) FROM mgp_popup_events GROUP BY 1, 2.
const POPUPS = GUIDE_POPUP_IDS; // guide-top10-popup/-card, guide-clubs-popup/-card
const PATH_RE = /^\/[\w\-/.]{0,200}$/;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const popup = String(body?.popup ?? "");
  const event = String(body?.event ?? "") as PopupEvent;
  if (!POPUPS.has(popup) || !POPUP_EVENTS.includes(event) || event === "signup") return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const ip = ipHash((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local");
  if (burstLimited(`ge:${ip}`, 20, 10 * 60_000)) return NextResponse.json({ ok: true });
  const path = typeof body?.path === "string" && PATH_RE.test(body.path) ? body.path : null;
  try {
    await recordPopupEvent(popup, event, path);
  } catch (err) {
    console.error("[mgp-guide] event save failed", (err as Error).message);
  }
  return NextResponse.json({ ok: true });
}
