import { unsubscribe } from "@/lib/best-fit/requests";
import { verifyToken } from "@/lib/best-fit/token";

// Unsubscribe link in the best-fit list email.
export async function GET(req: Request) {
  const id = verifyToken("u", new URL(req.url).searchParams.get("t"));
  const ok = !!id && id !== "expired";
  if (ok) await unsubscribe(id).catch((e) => console.error("[best-fit] unsubscribe failed", e));
  const msg = ok ? "You're unsubscribed. We won't email you again about your best-fit list." : "That link didn't work. Reply to any of our emails and we'll take you off the list.";
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>MyGuestPlayers</title><body style="font:17px/1.5 Arial,sans-serif;color:#0f3154;background:#f6f9fc;display:grid;place-items:center;min-height:90vh;margin:0;padding:20px"><div style="max-width:480px;background:#fff;border-radius:14px;padding:28px;text-align:center"><p>${msg}</p><p><a href="https://myguestplayers.com" style="color:#dc373e;font-weight:bold">MyGuestPlayers.com</a></p></div>`, { headers: { "content-type": "text/html; charset=utf-8" } });
}
