"use client";
// Club search email gate (Neil 2026-12-24): "Enter your email to see all N clubs". On success the API
// sets the unlock cookie (localStorage keeps a copy) and the page reloads with the full list.
import { useEffect, useRef, useState } from "react";
import { CLUB_GATE_COOKIE } from "@/lib/club-leagues";

export function ClubGate({ total }: { total: number }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const t0 = useRef(0);

  useEffect(() => {
    t0.current = Date.now();
    // Unlocked before but the cookie is gone (cleared, other browser profile): restore it quietly.
    try {
      if (localStorage.getItem(CLUB_GATE_COOKIE) === "1" && !document.cookie.includes(`${CLUB_GATE_COOKIE}=1`)) {
        document.cookie = `${CLUB_GATE_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
        window.location.reload();
      }
    } catch { /* private mode */ }
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setErr("Please enter a valid email address."); return; }
    setBusy(true);
    const website = String(new FormData(e.currentTarget).get("website") || "");
    const r = await fetch("/api/club-search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), website, _t: t0.current, page: window.location.pathname + window.location.search }),
    }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r || !r.ok) { setBusy(false); setErr(j.error || "Something went wrong. Please try again."); return; }
    try { localStorage.setItem(CLUB_GATE_COOKIE, "1"); } catch { /* private mode */ }
    window.location.reload();
  }

  return (
    <div className="cs-gate" role="region" aria-labelledby="cs-gate-h">
      <h3 id="cs-gate-h">Enter your email to see all {total.toLocaleString()} clubs</h3>
      <p>Free. You get the full club list with every filter, plus the occasional MyGuestPlayers update. Unsubscribe anytime.</p>
      <form onSubmit={submit} noValidate>
        <label className="cs-sr" htmlFor="cs-gate-email">Email</label>
        <input id="cs-gate-email" type="email" inputMode="email" autoComplete="email" required placeholder="you@example.com"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        {/* Honeypot: hidden from people, bots fill it in. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="cs-hp" aria-hidden="true" />
        <button type="submit" className="cs-go" disabled={busy}>{busy ? "Unlocking…" : "See all clubs"}</button>
      </form>
      {err && <p className="cs-gate-err" role="alert">{err}</p>}
      <p className="cs-gate-fine">We never share your email. <a href="https://www.soccer-near-me.com/privacy">Privacy policy</a></p>
    </div>
  );
}
