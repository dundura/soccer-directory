import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { recentEmailLeads, saveEmailLead } from "@/lib/db";
import { CLUB_GATE_COOKIE } from "@/lib/club-leagues";

// Club search email gate (Neil 2026-12-24): saves the email (source "club-search") and sets the
// cookie that unlocks the full list on myguestplayers.com/clubs. Honeypot + time trap + rate limit.
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({} as Record<string, unknown>));
  const email = String(b.email || "").trim().slice(0, 160);
  const page = String(b.page || "").slice(0, 300);
  // Bots: the hidden "website" field is filled, or the form was sent within 1.5 s of loading.
  const elapsed = Date.now() - Number(b._t || 0);
  const bot = !!String(b.website || "") || !(elapsed > 1500);
  if (!/^[^@\s]{1,64}@[^@\s.]+(\.[^@\s.]+)+$/.test(email) || /\.\./.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const ipHash = createHash("sha256").update(`club-search:${ip}`).digest("hex").slice(0, 32);
  if (!bot) {
    try {
      if ((await recentEmailLeads(ipHash)) >= 5) return NextResponse.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
      await saveEmailLead(email, "club-search", page, ipHash);
    } catch {
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  }
  // Bots get the same answer (no hint that they were spotted) but nothing is saved.
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CLUB_GATE_COOKIE, "1", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  return res;
}
