import { verifyToken } from "@/lib/best-fit/token";
import { unsubscribeSeries } from "@/lib/snm-mgp-followups";

// Unsubscribe link in the SNM/MGP follow-up series (works on both hosts; the page names the site it was opened on).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = verifyToken("s", url.searchParams.get("t"));
  const ok = !!id && id !== "expired";
  if (ok) await unsubscribeSeries(id).catch((e) => console.error("[snm-mgp followups] unsubscribe failed", e));
  const snm = /soccer-near-me/.test(url.hostname);
  const name = snm ? "Soccer Near Me" : "MyGuestPlayers";
  const site = snm ? "https://www.soccer-near-me.com" : "https://myguestplayers.com";
  const msg = ok ? "You're unsubscribed. We won't send you these tips again." : "That link didn't work. Reply to any of our emails and we'll take you off the list.";
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${name}</title><body style="font:17px/1.5 Arial,sans-serif;color:#0f3154;background:#f6f9fc;display:grid;place-items:center;min-height:90vh;margin:0;padding:20px"><div style="max-width:480px;background:#fff;border-radius:14px;padding:28px;text-align:center"><p>${msg}</p><p><a href="${site}" style="color:#dc373e;font-weight:bold">${name}</a></p></div>`, { headers: { "content-type": "text/html; charset=utf-8" } });
}
