import { coldUnsubscribeEmail, unsubscribeCold } from "@/lib/cold-unsubscribe";

export const dynamic = "force-dynamic";

// Unsubscribe link in the club cold outreach emails. GET (the link) records it and shows the page;
// POST is the one-click unsubscribe mail apps send from the List-Unsubscribe header (RFC 8058).
async function record(token: string | null): Promise<boolean> {
  const email = coldUnsubscribeEmail(token);
  if (!email) return false;
  try {
    await unsubscribeCold(email);
    return true;
  } catch (e) {
    console.error("[cold] unsubscribe failed", e);
    return false;
  }
}

export async function GET(req: Request) {
  const ok = await record(new URL(req.url).searchParams.get("t"));
  const msg = ok
    ? "<p style=\"font-size:22px;font-weight:bold;margin:0 0 8px\">You're unsubscribed.</p><p style=\"margin:0\">We won't email you about Soccer Near Me again.</p>"
    : "<p style=\"margin:0\">That link didn't work. Reply to any of our emails and we'll take you off the list.</p>";
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Soccer Near Me</title><body style="font:17px/1.5 Arial,sans-serif;color:#0f3154;background:#f6f9fc;display:grid;place-items:center;min-height:90vh;margin:0;padding:20px"><div style="max-width:480px;background:#fff;border-radius:14px;padding:28px;text-align:center">${msg}<p style="margin:16px 0 0"><a href="https://www.soccer-near-me.com" style="color:#dc373e;font-weight:bold">Soccer Near Me</a></p></div>`, { headers: { "content-type": "text/html; charset=utf-8" } });
}

export async function POST(req: Request) {
  const ok = await record(new URL(req.url).searchParams.get("t"));
  return new Response(ok ? "Unsubscribed" : "Bad link", { status: ok ? 200 : 400 });
}
