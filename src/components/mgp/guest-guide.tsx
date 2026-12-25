"use client";
// "Get the free guide" (Top 10 Tournaments and College Showcases to Guest Play In, Neil approved 2026-12-25) on the
// MyGuestPlayers guest play pages (src/lib/mgp-guide/routes.ts):
// - GuestGuidePopup (MgpLayout): pops up once per visitor after ~20 s or 50% scroll. Showing or closing it hides it for
//   30 days; signing up hides it for good. On these pages it replaces the "Find my best fit" auto-popup.
// - GuestGuideCard (MgpPage): an inline "Free guide" card at the end of the page, so the guide is reachable without it.
// Copy: ChatGPT Audit Packs/MGP-guest-play-top10-guide/02-Copy.txt (popup section), word for word.
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { isGuestGuidePath, normalizeGuidePath } from "@/lib/mgp-guide/routes";
import "./guest-guide.css";

const COPY = {
  headline: "Free guide: Top 10 tournaments and college showcases to guest play in.",
  line: "Where to play, the rules to follow, and how to find a spot. Sent to your inbox.",
  first: "First name",
  email: "Email",
  button: "Send me the guide",
  small: "We'll also send a few tips on guest playing. Unsubscribe anytime.",
  success: "Check your inbox. Your guide is on its way.",
  badEmail: "Please enter a valid email.",
};
const COVER = "/guides/top-10-guest-play-cover.webp";

const HIDE_UNTIL = "gg-top10-hide-until"; // localStorage: ms; shown/closed = now + 30 days, signed up = forever
const DONE = "gg-top10-done"; // localStorage: "1" once signed up
const DAYS_30 = 30 * 86400_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

function safe<T>(fn: () => T, fallback: T): T {
  try { return fn(); } catch { return fallback; }
}
const hideFor = (ms: number) => safe(() => localStorage.setItem(HIDE_UNTIL, String(Date.now() + ms)), undefined);
const signedUp = () => safe(() => localStorage.getItem(DONE) === "1", false);

function track(popup: string, event: "shown" | "closed", path: string) {
  try {
    void fetch("/api/mgp-guide/event", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ popup, event, path }), keepalive: true }).catch(() => {});
  } catch { /* tracking never breaks the page */ }
}

/** The form (popup and card). */
function GuideForm({ via, onDone, autoFocus }: { via: "popup" | "card"; onDone?: () => void; autoFocus?: boolean }) {
  const id = useId();
  const pathname = usePathname();
  const [first, setFirst] = useState("");
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (autoFocus) firstRef.current?.focus(); }, [autoFocus]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const addr = email.trim();
    if (!EMAIL_RE.test(addr)) { setError(COPY.badEmail); return; }
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/mgp-guide", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ first: first.trim(), email: addr, website: hp, via, path: normalizeGuidePath(pathname) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(typeof data.error === "string" ? data.error : COPY.badEmail); return; }
      safe(() => localStorage.setItem(DONE, "1"), undefined);
      hideFor(100 * 365 * 86400_000);
      setDone(true);
      onDone?.();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className="gg-success" role="status">{COPY.success}</p>;
  return (
    <form className="gg-form" onSubmit={submit} noValidate>
      <div className="gg-field">
        <label htmlFor={`${id}-f`}>{COPY.first}</label>
        <input ref={firstRef} id={`${id}-f`} name="first" type="text" autoComplete="given-name" required maxLength={40} value={first} onChange={(e) => setFirst(e.target.value)} />
      </div>
      <div className="gg-field">
        <label htmlFor={`${id}-e`}>{COPY.email}</label>
        <input id={`${id}-e`} name="email" type="email" inputMode="email" autoComplete="email" required maxLength={254} value={email}
          onChange={(e) => { setEmail(e.target.value); if (error) setError(""); }}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-err` : undefined} />
      </div>
      {/* Honeypot: hidden from people, bots fill it. */}
      <input className="gg-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />
      {error && <p id={`${id}-err`} className="gg-error" role="alert">{error}</p>}
      <button type="submit" className="mg-btn mg-primary gg-submit" disabled={busy}>{busy ? "Sending…" : COPY.button}</button>
      <p className="gg-small">{COPY.small}</p>
    </form>
  );
}

/** The once-per-visitor popup. Mounted once in the MyGuestPlayers layout; does nothing off the guest play pages. */
export function GuestGuidePopup() {
  const pathname = usePathname();
  const active = isGuestGuidePath(pathname);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!active || open) return;
    if (signedUp()) return;
    const until = Number(safe(() => localStorage.getItem(HIDE_UNTIL), null) ?? 0);
    if (Date.now() < until) return;
    let done = false;
    const fire = () => {
      if (done) return;
      if (signedUp()) { done = true; cleanup(); return; }
      if (document.querySelector("[aria-modal='true']")) return; // another dialog is open: try again later
      done = true;
      cleanup();
      opener.current = (document.activeElement as HTMLElement) ?? null;
      hideFor(DAYS_30);
      setOpen(true);
      track("guide-top10-popup", "shown", normalizeGuidePath(window.location.pathname));
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= 0.5) fire();
    };
    const start = Date.now();
    const timer = window.setTimeout(fire, 20_000);
    // If another dialog was open at 20 s, try again every few seconds.
    const retry = window.setInterval(() => { if (Date.now() - start > 20_000) fire(); }, 3000);
    window.addEventListener("scroll", onScroll, { passive: true });
    function cleanup() {
      window.clearTimeout(timer);
      window.clearInterval(retry);
      window.removeEventListener("scroll", onScroll);
    }
    return cleanup;
  }, [active, open, pathname]);

  const close = useCallback((tracked = true) => {
    setOpen(false);
    if (tracked) track("guide-top10-popup", "closed", normalizeGuidePath(window.location.pathname));
    opener.current?.focus?.();
  }, []);

  // Lock the page scroll while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { e.stopPropagation(); close(); return; }
    if (e.key !== "Tab" || !dialog.current) return;
    const items = Array.from(dialog.current.querySelectorAll<HTMLElement>("button, input:not([tabindex='-1']), a[href]")).filter((el) => !el.hasAttribute("disabled"));
    if (!items.length) return;
    const firstEl = items[0], lastEl = items[items.length - 1];
    if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
  };

  if (!active || !open) return null;
  return createPortal(
    <div className="gg-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={dialog} className="gg-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown}>
        <button type="button" className="gg-close" onClick={() => close()} aria-label="Close">
          <X size={20} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <div className="gg-body">
          <img className="gg-cover" src={COVER} width={440} height={569} alt="" />
          <div className="gg-text">
            <h2 id={titleId} className="gg-title">{COPY.headline}</h2>
            <p className="gg-line">{COPY.line}</p>
            <GuideForm via="popup" autoFocus />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Inline "Free guide" card at the end of the guest play pages (MgpPage). */
export function GuestGuideCard() {
  const pathname = usePathname();
  const titleId = useId();
  if (!isGuestGuidePath(pathname)) return null;
  return (
    <section className="gg-card-wrap" aria-labelledby={titleId}>
      <div className="mg-wrap">
        <div className="gg-card mg-panel">
          <img className="gg-cover gg-cover-card" src={COVER} width={440} height={569} alt="" loading="lazy" />
          <div className="gg-text">
            <h2 id={titleId} className="gg-title">{COPY.headline}</h2>
            <p className="gg-line">{COPY.line}</p>
            <GuideForm via="card" />
          </div>
        </div>
      </div>
    </section>
  );
}
