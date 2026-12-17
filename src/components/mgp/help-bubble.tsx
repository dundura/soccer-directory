"use client";
// Help bubble like the Anytime Soccer Training app (Neil 2026-12-17): red chat button bottom-right
// with a "Help" label; the panel sends the question to us by email and we reply by email.
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

const LABEL_KEY = "mgp-help-label-hidden";

export function HelpBubble() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [labelHidden, setLabelHidden] = useState(true);
  const [email, setEmail] = useState("");
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setLabelHidden(localStorage.getItem(LABEL_KEY) === "1"); }, []);
  const signedInEmail = session?.user?.email || "";

  async function send() {
    setBusy(true); setError("");
    const r = await fetch("/api/guest-play/help", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: signedInEmail || email, question, page: window.location.pathname }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setError(j.error || "Could not send. Please try again."); return; }
    setSent(true); setQuestion("");
  }

  return (
    <div className="fixed right-4 bottom-5 md:bottom-12 z-[2000]">
      {open && (
        <div className="mb-2.5 flex w-[min(360px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-[#DFE5EE] bg-white shadow-[0_12px_34px_rgba(15,38,66,0.22)]">
          <div className="flex items-center justify-between bg-[#0F2642] px-3.5 py-3">
            <div><div className="text-[14px] font-extrabold text-white">Help</div><div className="text-[11px] text-white/65">Ask us anything</div></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="px-1 text-[20px] leading-none text-white/80">×</button>
          </div>
          <div className="border-b border-[#DCFCE7] bg-[#F0FDF4] px-3 py-1.5 text-center text-[11px] font-bold text-[#15803D]">⏱ We usually reply within 24 hours</div>
          <div className="space-y-2.5 p-3">
            {sent ? (
              <div className="py-6 text-center"><div className="mb-1.5 text-[26px]">✅</div><p className="text-[13px] leading-relaxed text-[#475569]">Thanks! We got your question<br />and will reply by email.</p>
                <button type="button" onClick={() => setSent(false)} className="mt-3 text-[13px] font-bold text-accent">Ask something else</button></div>
            ) : (<>
              {!signedInEmail && <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" aria-label="Your email"
                className="w-full rounded-lg border border-[#DFE5EE] px-3 py-2.5 text-[14px] text-primary outline-none focus:border-primary" />}
              <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={4} placeholder="Type your question..." aria-label="Your question"
                className="w-full resize-none rounded-lg border border-[#DFE5EE] px-3 py-2.5 text-[14px] text-primary outline-none focus:border-primary" />
              {error && <p role="alert" className="text-[13px] font-semibold text-accent">{error}</p>}
              <button type="button" onClick={send} disabled={busy || !question.trim()} className="w-full rounded-lg bg-accent py-2.5 text-[14px] font-extrabold text-white disabled:bg-[#C9D2DE]">{busy ? "Sending..." : "Send"}</button>
            </>)}
          </div>
        </div>
      )}
      <div className="flex items-center justify-end gap-2">
        {!open && !labelHidden && (
          <div className="flex items-center rounded-full border border-[#DFE5EE] bg-white shadow-[0_4px_14px_rgba(15,38,66,0.14)]">
            <button type="button" onClick={() => setOpen(true)} className="py-1.5 pl-3.5 pr-1 text-[12.5px] font-extrabold text-[#0F2642]">Help</button>
            <button type="button" onClick={() => { setLabelHidden(true); localStorage.setItem(LABEL_KEY, "1"); }} aria-label="Hide this" title="Hide this" className="py-1.5 pl-1 pr-3 text-[16px] leading-none text-[#94A3B8]">×</button>
          </div>
        )}
        <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Help" className="h-[52px] w-[52px] shrink-0 rounded-full bg-accent text-[23px] text-white shadow-[0_6px_18px_rgba(220,55,62,0.42)]">
          {open ? "×" : "💬"}
        </button>
      </div>
    </div>
  );
}
