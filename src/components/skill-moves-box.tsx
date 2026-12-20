"use client";

import { useState } from "react";

// "Practice 1,000s of skill moves at home" box from anytime-soccer.com, at the end of
// every blog post on Soccer Near Me and My Guest Players (Neil 2026-12-20).
const AST = "https://www.anytime-soccer.com";

export function SkillMovesBox({ site }: { site: "snm" | "mgp" }) {
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    setError("");
    if (!firstName.trim()) return setError("Please enter your first name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Please enter a valid email address.");
    setBusy(true);
    try {
      const res = await fetch("/api/moves-unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: firstName.trim(), email: email.trim(), website: trap, landingPage: `${window.location.href}${window.location.search ? "&" : "?"}utm_source=${site}&utm_medium=blog` }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Something went wrong. Please try again.");
      setSent(email.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const field = "w-full min-w-0 bg-white border-2 border-[#DCE3EA] focus:border-[#0F3154] outline-none rounded-lg px-4 py-3 text-base text-[#0F3154]";

  return (
    <div className="not-prose my-10 rounded-2xl overflow-hidden border border-[#DCE3EA] bg-gradient-to-br from-white to-[#EEF3F9] md:grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <img src={`${AST}/moves/unlock-player-mobile.webp`} alt="" className="md:hidden w-full h-auto block" width={772} height={501} loading="lazy" />
      <div className="p-6 sm:p-9">
        {sent ? (
          <div className="text-center py-2" role="status">
            <p className="text-3xl font-extrabold text-[#0F3154]">Check your email</p>
            <p className="text-[#0F3154]/80 mt-2">We sent a confirm link to <b className="break-all">{sent}</b>. Tap it and every move opens.</p>
            <p className="text-xs text-[#0F3154]/60 mt-3">Not there? Check spam or promotions, or{" "}
              <button type="button" className="underline font-semibold" onClick={() => setSent("")}>try again</button>.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="relative" noValidate>
            <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" value={trap} onChange={(e) => setTrap(e.target.value)} />
            <p className="italic uppercase font-extrabold leading-[0.95] tracking-tight text-[32px] sm:text-[44px]" style={{ fontFamily: "'Arial Narrow', Arial, sans-serif" }}>
              <span className="text-[#0F3154] block">Practice 1,000s of</span>
              <span className="text-[#DC373E] block">skill moves at home</span>
            </p>
            <p className="text-[#0F3154]/75 text-base sm:text-lg mt-3 leading-relaxed">Get free access to 1,000s of skill moves. Help your player build a better touch and more confidence on the ball, a few minutes a day.</p>
            <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr] mt-5">
              <input className={field} type="text" autoComplete="given-name" placeholder="First name" aria-label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={60} />
              <input className={field} type="email" autoComplete="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} />
              <button type="submit" disabled={busy} className="sm:col-span-2 bg-[#DC373E] hover:bg-[#b92a31] disabled:opacity-60 text-white font-bold text-lg px-6 py-3.5 rounded-lg transition-colors">
                {busy ? "Opening…" : "Create free account"}
              </button>
            </div>
            {error && <p className="text-[#DC373E] text-sm font-semibold mt-2" role="alert">{error}</p>}
            <p className="text-xs sm:text-sm text-[#0F3154]/60 mt-3 text-center">We&rsquo;ll also send you free training tips from Anytime Soccer Training. Unsubscribe anytime.</p>
          </form>
        )}
      </div>
      <div className="hidden md:block relative" style={{ clipPath: "polygon(14% 0, 100% 0, 100% 100%, 0 100%)" }}>
        <img src={`${AST}/moves/unlock-player.webp`} alt="" className="absolute inset-0 w-full h-full object-cover" width={786} height={820} loading="lazy" />
      </div>
    </div>
  );
}
