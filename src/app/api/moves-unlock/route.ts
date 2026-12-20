import { NextResponse } from "next/server";

// Skill Moves free account box on blog posts (Neil 2026-12-20). Forwards to the
// Anytime Soccer Training API server to server (its CORS only allows anytime-soccer.com).
// The confirm email links to anytime-soccer.com/moves/confirm.
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const firstName = String(b.firstName || "").trim().slice(0, 60);
  const email = String(b.email || "").trim().slice(0, 120);
  if (!firstName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "Please enter your first name and a valid email." }, { status: 400 });
  }
  const r = await fetch("https://api.anytime-soccer.com/newsletters/moves-unlock", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firstName, email, website: String(b.website || ""), landingPage: String(b.landingPage || "").slice(0, 500) }),
  }).catch(() => null);
  if (!r) return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 502 });
  const j = await r.json().catch(() => ({}));
  return NextResponse.json(j, { status: r.status });
}
