"use client";
// "Get all 10 by email" (double opt-in): first name + email -> check-inbox screen with a resend link.
import { useState } from "react";
import { ArrowRight, Mail, MailCheck } from "lucide-react";
import type { Answers } from "@/lib/best-fit/shared";
import { suggestEmail } from "@/lib/best-fit/email-typo";

export function BestFitEmailForm({ guide, answers, from, noun, blurb, count = 10 }: { guide: string; answers: Answers; from?: string; noun: string; blurb?: string; count?: number }) {
  const [first, setFirst] = useState("");
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [rid, setRid] = useState<string | null>(null);
  const [resent, setResent] = useState("");
  const [fix, setFix] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setFix(null);
    if (!first.trim()) return setErr("Please enter your first name.");
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return setErr("Please enter a valid email.");
    const typo = suggestEmail(email);
    if (typo) return setFix(typo);
    setBusy(true);
    try {
      const res = await fetch("/api/best-fit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ guide, answers, from, first, email, website: hp }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok && data.suggest) setFix(data.suggest);
      else if (!res.ok) setErr(data.error || "Something went wrong. Please try again.");
      else setRid(data.rid || "");
    } catch {
      setErr("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setResent("");
    const res = await fetch("/api/best-fit/resend", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rid }) });
    const data = await res.json().catch(() => ({}));
    setResent(res.ok ? "Sent again. Check your inbox (and spam folder)." : data.error || "Please try again in a minute.");
  }

  if (rid !== null) {
    return (
      <section className="bfr-mail bfr-inbox" aria-live="polite">
        <div className="bfr-env" aria-hidden="true"><MailCheck size={30} strokeWidth={1.8} /></div>
        <h2>Check your inbox.</h2>
        <p>Click the link in the email to see your list of {count} {noun} and get the PDF. We sent the link to <b>{email.trim()}</b>.</p>
        {rid && <p className="bfr-resend">Didn&apos;t get it? <button type="button" className="bfr-link" onClick={resend}>Resend the email</button></p>}
        {resent && <p role="status">{resent}</p>}
      </section>
    );
  }

  return (
    <section className="bfr-mail" aria-labelledby="bfr-mail-h">
      <div className="bfr-mail-intro">
        <h2 id="bfr-mail-h"><span className="bfr-mail-ic" aria-hidden="true"><Mail size={20} strokeWidth={1.9} /></span>Get your list by email.</h2>
        <p>{blurb ?? `Your full list of ${count} ${noun}, with why each one fits and a link to every page.`}</p>
      </div>
      <form className="bfz-form" onSubmit={submit} noValidate>
        <label>First name<input name="first" autoComplete="given-name" maxLength={40} value={first} onChange={(e) => setFirst(e.target.value)} /></label>
        <label>Parent email<input name="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => { setEmail(e.target.value); setFix(null); }} /></label>
        {fix && <p className="bfz-err" role="alert">Did you mean <button type="button" className="bfr-link" onClick={() => { setEmail(fix); setFix(null); }}>{fix}</button>?</p>}
        <div className="bfz-hp" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label></div>
        <button type="submit" disabled={busy}>{busy ? "Sending…" : <>Email me the {count} <ArrowRight size={20} strokeWidth={2.2} aria-hidden="true" /></>}</button>
        {err && <p className="bfz-err" role="alert">{err}</p>}
        <p className="bfz-consent">We&apos;ll email your list and occasional guest-player tips. Unsubscribe anytime.</p>
      </form>
    </section>
  );
}
