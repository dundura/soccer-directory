"use client";
// The state landing page form (first name + email; the state comes from the URL). Posts to /api/mgp-guide like the
// club search wall: guide find-your-club, this state, wall: true (the confirm email), and the return path
// /top-soccer-clubs#<state> for the confirm link.
import { useRef, useState } from "react";

export function ClubGuideLandingForm({ slug, name }: { slug: string; name: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bad, setBad] = useState<"" | "first" | "email">("");
  const [done, setDone] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const thanksRef = useRef<HTMLDivElement>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const first = String(f.get("first") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    if (!first) { setError("Please enter your first name."); setBad("first"); firstRef.current?.focus(); return; }
    if (!emailRef.current?.checkValidity() || !email.includes("@")) { setError("Please enter a valid email."); setBad("email"); emailRef.current?.focus(); return; }
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/mgp-guide", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guide: "find-your-club", first, email, state: slug, website: String(f.get("website") ?? ""), via: "popup",
          path: `/club-guide/${slug}`, wall: true, ret: `/top-soccer-clubs#${slug}` }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok !== true) throw new Error(typeof data.error === "string" ? data.error : "");
      setDone(true);
      requestAnimationFrame(() => thanksRef.current?.focus());
    } catch (err) {
      setError((err as Error).message || "We couldn't send the guide. Please try again.");
    } finally { setBusy(false); }
  }

  if (done) {
    return (
      <div className="cgl-thanks" ref={thanksRef} role="status" tabIndex={-1}>
        <h2>Check your inbox.</h2>
        <p>Your {name} PDF and the link to the full club list are on the way.</p>
        <p>Tap <b>Download My Free Guide</b> in the email. It also opens every {name} club on MyGuestPlayers.</p>
      </div>
    );
  }
  return (
    <form className="cgl-form" onSubmit={submit} onInput={() => { setError(""); setBad(""); }} noValidate aria-label="Get the free guide">
      <div className="cgl-fields">
        <label>First name<input ref={firstRef} name="first" autoComplete="given-name" placeholder="First name" required maxLength={40} aria-invalid={bad === "first" || undefined} /></label>
        <label>Email<input ref={emailRef} type="email" name="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} aria-invalid={bad === "email" || undefined} /></label>
      </div>
      {/* Honeypot: people never see it. */}
      <input className="cgl-hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div role="alert" className="cgl-error">{error}</div>
      <button type="submit" disabled={busy}>{busy ? "Sending..." : `Send me the ${name} guide`}</button>
      <small>Free. No spam. Unsubscribe anytime.</small>
    </form>
  );
}
