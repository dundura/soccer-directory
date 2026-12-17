import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getUserByEmail, createUser } from "@/lib/db";
import { sendSignupEmails } from "@/lib/signup-emails";
import { sendMgpSignupEmails } from "@/lib/mgp-signup-emails";

// New accounts join the Anytime Soccer Training newsletter (Neil, 2026-12-01): the
// "Soccer Near Me accounts" list, which also adds them to the evergreen newsletter.
// The visitor's own IP is passed on so the newsletter's per-IP limit counts them,
// not this server. Never throws: a newsletter hiccup must not fail the sign-up.
async function addToNewsletter(req: Request, user: { name: string; email: string }, from?: string) {
  try {
    const [firstName, ...rest] = String(user.name || "").trim().split(/\s+/);
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    await fetch("https://api.anytime-soccer.com/newsletters/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(ip ? { "X-Forwarded-For": ip } : {}) },
      body: JSON.stringify({
        email: user.email,
        firstName: firstName || undefined,
        lastName: rest.join(" ") || undefined,
        sequence: "snm-account",
        source: "soccer-near-me",
        landingPage: from && /^\/[A-Za-z0-9/_-]*$/.test(from) ? "https://www.soccer-near-me.com" + from : "https://www.soccer-near-me.com",
      }),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(timer));
  } catch {
    // ignored on purpose
  }
}

export async function POST(req: Request) {
  try {
    const { email, password, name, from } = await req.json();

    if (!email || !password || !name) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const id = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const passwordHash = await bcrypt.hash(password, 10);
    await createUser(id, email, name, passwordHash);
    // Sign-ups on myguestplayers.com get the MyGuestPlayers emails instead.
    const onMgp = /myguestplayers\.com/i.test(req.headers.get("host") || "");
    if (onMgp) await sendMgpSignupEmails({ name, email });
    else await sendSignupEmails({ name, email }, typeof from === "string" ? from : undefined);
    await addToNewsletter(req, { name, email }, typeof from === "string" ? from : undefined);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
