// MyGuestPlayers Help bubble (Neil 2026-12-17): the question is emailed to Neil, reply-to the asker.
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { auth } from "@/lib/auth";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export async function POST(req: Request) {
  const raw = await req.json().catch(() => ({}));
  if (raw.website) return NextResponse.json({ ok: true }); // honeypot
  const session = await auth();
  const email = String(session?.user?.email || raw.email || "").trim().slice(0, 200);
  const name = String(session?.user?.name || raw.name || "").trim().slice(0, 100);
  const question = String(raw.question || "").trim().slice(0, 3000);
  const page = String(raw.page || "").slice(0, 300);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Add your email so we can reply." }, { status: 400 });
  if (question.length < 3) return NextResponse.json({ error: "Type your question." }, { status: 400 });
  const key = process.env.RESEND_API_KEY;
  if (!key) return NextResponse.json({ error: "Help is not available right now." }, { status: 503 });
  await new Resend(key).emails.send({
    from: "MyGuestPlayers <notifications@soccer-near-me.com>",
    to: ["neil@anytime-soccer.com"], replyTo: email,
    subject: `MyGuestPlayers help: ${name || email}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0F3154;"><p><strong>${esc(name || "Someone")}</strong> (${esc(email)}) asked:</p><p style="background:#f5f8fb;border-left:4px solid #DC373E;padding:12px 16px;white-space:pre-wrap;">${esc(question)}</p>${page ? `<p style="color:#64748b;font-size:13px;">Page: ${esc(page)}</p>` : ""}<p style="color:#64748b;font-size:13px;">Reply to this email to answer them.</p></div>`,
  });
  return NextResponse.json({ ok: true });
}
