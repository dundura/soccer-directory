import { verifyToken } from "@/lib/best-fit/token";
import { unsubscribeGuideLead } from "@/lib/mgp-guide/store";
import { GUEST_GUIDE } from "@/lib/mgp-guide/guides";

// Unsubscribe link in the MyGuestPlayers guide emails (every guide): stops the rest of that guide's emails (and the
// Evergreen hand-off).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = verifyToken("g", url.searchParams.get("t"));
  const ok = !!id && id !== "expired";
  const def = ok ? await unsubscribeGuideLead(id).catch((e) => { console.error("[mgp-guide] unsubscribe failed", e); return null; }) : null;
  const msg = ok ? (def ?? GUEST_GUIDE).unsubscribedMessage : "That link didn't work. Reply to any of our emails and we'll take you off the list.";
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>MyGuestPlayers</title><body style="font:17px/1.5 Arial,sans-serif;color:#0f3154;background:#f6f9fc;display:grid;place-items:center;min-height:90vh;margin:0;padding:20px"><div style="max-width:480px;background:#fff;border-radius:14px;padding:28px;text-align:center"><p>${msg}</p><p><a href="https://myguestplayers.com" style="color:#dc373e;font-weight:bold">MyGuestPlayers</a></p></div>`, { headers: { "content-type": "text/html; charset=utf-8" } });
}
