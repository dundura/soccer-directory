"use client";
// "Get the free guide" popups + inline cards for the MyGuestPlayers free guides (pages: src/lib/mgp-guide/routes.ts).
// One popup per page: each guide only runs on its own pages, and the page lists don't overlap.
// - Popup (MgpLayout + SiteChrome): pops up once per visitor after ~20 s or 50% scroll. Showing or closing it hides it
//   for 30 days; signing up hides it for good. On these pages it replaces the "Find my best fit" auto-popup.
// - Card (MgpPage + SiteChrome): an inline "Free guide" card at the end of the page, so the guide is reachable without it.
// Guides:
//   Guest play guide (Top 10 Tournaments and College Showcases to Guest Play In, Neil approved 2026-12-25), guest play
//   pages. Copy: ChatGPT Audit Packs/MGP-guest-play-top10-guide/02-Copy.txt (popup section), word for word.
//   Club guide (Find Your Club: Top-Ranked Youth Soccer Clubs in Every State., Neil approved 2026-12-25), club pages.
//   Copy: Downloads/Find Your Club (final)/source/03-Popup-and-Email-Sequence.txt (part 1), word for word. Adds an
//   optional state (email 3 links to it), waits while the visitor is typing in a form, and on /top-soccer-clubs opens on
//   the scroll rule only. Each state on /top-soccer-clubs has a "Get the <State> guide (free)." button
//   (ClubGuideStateButton) that opens this popup with its state picked; /clubs?state=XX and /top-soccer-clubs#<state>
//   pick that state too. Email 1 then sends the state's own PDF (src/lib/mgp-guide/club/state-pdfs.ts).
//   Futsal guide (Top Youth Futsal Clubs in the U.S., Neil approved 2026-12-25), futsal pages (/futsal, /futsal/<slug>).
//   Copy: Downloads/Futsal-Campaign (final)/03-Popup-and-Email-Sequence.txt (part 1), word for word. Waits while the
//   visitor is typing in a form or using the page's filters.
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { ALL_GUIDE_STATES_PUBLISHED } from "@/lib/mgp-guide/club/landing";
import { clubGuideScrollOnly, isClubGuidePath, isFutsalGuidePath, isGuestGuidePath, normalizeGuidePath } from "@/lib/mgp-guide/routes";
import { US_STATES } from "@/lib/best-fit/shared";
import { CLUB_CONFIRMED_COOKIE } from "@/lib/club-leagues";
import "./guest-guide.css";

type GuideUi = {
  guide: "guest-top10" | "find-your-club" | "futsal-clubs" | "pro-rel";
  copy: { headline: string; line: string; first: string; email: string; button: string; small: string; success: string; badEmail: string; state?: string; successTitle?: string };
  cover: string;
  /** localStorage: ms; shown/closed = now + 30 days, signed up = forever */
  hideKey: string;
  /** localStorage: "1" once signed up */
  doneKey: string;
  popup: string;
  isPath: (p: string | null | undefined) => boolean;
  /** No 20-second timer on this page (scroll rule only). */
  scrollOnly?: (p: string | null | undefined) => boolean;
  /** Don't open while the visitor is typing in a form on the page. */
  waitWhileTyping?: boolean;
};

const GUEST_UI: GuideUi = {
  guide: "guest-top10",
  copy: {
    headline: "Free guide: Top 10 tournaments and college showcases to guest play in.",
    line: "Where to play, the rules to follow, and how to find a spot. Sent to your inbox.",
    first: "First name",
    email: "Email",
    button: "Send me the guide",
    small: "We'll also send a few tips on guest playing. Unsubscribe anytime.",
    success: "Check your inbox. Your guide is on its way.",
    badEmail: "Please enter a valid email.",
  },
  cover: "/guides/top-10-guest-play-cover.webp",
  hideKey: "gg-top10-hide-until",
  doneKey: "gg-top10-done",
  popup: "guide-top10-popup",
  isPath: isGuestGuidePath,
};

const CLUB_UI: GuideUi = {
  guide: "find-your-club",
  copy: {
    headline: "Free guide: Top-ranked youth soccer clubs in every state.",
    line: "Built from public information, this list is a starting point to help your search. It is not a measure of player development or coaching.",
    first: "First name",
    email: "Email",
    state: "Your state (optional)",
    button: "Send me the guide",
    small: "We'll also send a few short tips on finding a club. Unsubscribe anytime.",
    success: "Check your inbox. Your guide is on its way.",
    badEmail: "Please enter a valid email.",
  },
  cover: "/guides/find-your-club-cover.webp",
  hideKey: "topclubs-guide-closed",
  doneKey: "topclubs-guide-done",
  popup: "guide-clubs-popup",
  isPath: isClubGuidePath,
  scrollOnly: clubGuideScrollOnly,
  waitWhileTyping: true,
};

const FUTSAL_UI: GuideUi = {
  guide: "futsal-clubs",
  copy: {
    headline: "Free guide: Top youth futsal clubs in the U.S.",
    line: "20 notable clubs, why futsal builds quick feet, and how to find a program near you.",
    first: "First name",
    email: "Email",
    button: "Send me the guide",
    small: "We'll also send a few futsal tips. Unsubscribe anytime.",
    success: "Check your inbox. Your guide is on its way.",
    badEmail: "Please enter a valid email.",
  },
  cover: "/guides/top-youth-futsal-clubs-cover.webp",
  hideKey: "futsal-guide-closed",
  doneKey: "futsal-guide-done",
  popup: "guide-futsal-popup",
  isPath: isFutsalGuidePath,
  waitWhileTyping: true,
};

/** Pro/rel ebook (preview 2026-12-25): no auto popup anywhere yet; only the sign-up dialog on its own page
 *  (myguestplayers.com/promotion-and-relegation, ProRelSignupButton). */
const PROREL_UI: GuideUi = {
  guide: "pro-rel",
  copy: {
    headline: "Get the free ebook.",
    line: "Where should we send your copy?",
    first: "First name",
    email: "Email address",
    button: "Send me the ebook",
    small: "We'll also send a few short tips for soccer parents. Unsubscribe anytime.",
    successTitle: "Check your inbox.",
    success: "Your ebook is on its way. Check your spam folder if it doesn't arrive.",
    badEmail: "Please enter a valid email.",
  },
  cover: "/guides/prorel/cover.jpg",
  hideKey: "prorel-guide-closed",
  doneKey: "prorel-guide-done",
  popup: "guide-prorel-popup",
  isPath: () => false,
};

/** "North Carolina" -> "north-carolina" (the state's anchor on /top-soccer-clubs; the server checks it again). */
const stateSlug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const STATE_OPTIONS = US_STATES.map(([code, n]) => ({ code, n, slug: stateSlug(n) }));
/** Event the state buttons send to open the club guide popup with a state picked. */
const CLUB_OPEN_EVENT = "mgp-club-guide:open";
/** The state the page is about: /clubs?state=NC or /top-soccer-clubs#north-carolina (or #north-carolina-charlotte). */
function pageState(): string {
  return safe(() => {
    const q = new URLSearchParams(window.location.search).get("state")?.toUpperCase();
    const byCode = q && STATE_OPTIONS.find((o) => o.code === q);
    if (byCode) return byCode.slug;
    const h = decodeURIComponent(window.location.hash.slice(1));
    const byHash = h && [...STATE_OPTIONS].sort((a, b) => b.slug.length - a.slug.length).find((o) => h === o.slug || h.startsWith(`${o.slug}-`));
    return byHash ? byHash.slug : "";
  }, "");
}

const DAYS_30 = 30 * 86400_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

function safe<T>(fn: () => T, fallback: T): T {
  try { return fn(); } catch { return fallback; }
}
const hideFor = (ui: GuideUi, ms: number) => safe(() => localStorage.setItem(ui.hideKey, String(Date.now() + ms)), undefined);
const signedUp = (ui: GuideUi) => safe(() => localStorage.getItem(ui.doneKey) === "1", false);
/** A field on the page has focus, or anything in a search/filter toolbar (not counting our own dialog). */
const typingInForm = () => {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el.closest(".gg-dialog")) return false;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || !!el.closest("[role='search']");
};

function track(popup: string, event: "shown" | "closed", path: string) {
  try {
    void fetch("/api/mgp-guide/event", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ popup, event, path }), keepalive: true }).catch(() => {});
  } catch { /* tracking never breaks the page */ }
}

/** Club guide with a state picked: the headline says that state (no "every state") and the cover is its own PDF's
 *  page 1 (public/guides/find-your-club/covers/<state>.webp, written by scripts/build-state-club-guides.mts). */
const stateOf = (slug: string) => STATE_OPTIONS.find((o) => o.slug === slug);
const stateLabel = (o: { code: string; n: string }) => (o.code === "DC" ? "Washington, DC" : o.n);
function headlineFor(ui: GuideUi, slug: string): string {
  const o = ui.copy.state && slug ? stateOf(slug) : undefined;
  return o ? `Free guide: Top-ranked youth soccer clubs in ${stateLabel(o)}.` : ui.copy.headline;
}
function coverFor(ui: GuideUi, slug: string): string {
  return ui.copy.state && slug && stateOf(slug) ? `/guides/find-your-club/covers/${slug}.webp` : ui.cover;
}

// ---------------------------------------------------------------- sign-up wall (Neil 2026-12-25)
// "They see some, and then it's walled": club and team searches and /top-soccer-clubs show the first 3 results; the rest
// sit behind <SignupWall>, whose button opens the Find Your Club sign-up (first name, email, optional state). Signing up
// starts the Find Your Club emails; email 1 (the book) has a red "Confirm and see every club" button, the signed confirm
// link ("they need to confirm address to see the teams and clubs"); a repeat sign-up gets a fresh confirm email. The link sets the signed mgp_clubs_confirmed cookie for a year ("then it needs to remember them") and
// comes back to the page, unlocked (src/lib/mgp-guide/club/wall.ts). Signed-in visitors pass. Club pages are never walled.
const WALL_OPEN = "mgp-signup-wall:open";
const WALL_UNLOCKED = "mgp-signup-wall:unlocked";
/** localStorage copy of the confirmed state (kept in sync with the cookie; on its own it unlocks nothing). */
const CONFIRMED_KEY = "mgp-clubs-confirmed";
/** sessionStorage: signed in this visit (the server pages check the session themselves). */
const SIGNED_IN_KEY = "mgp-clubs-signed-in";

/** Confirmed their email on this device (the cookie the confirm link sets), or signed in this visit. */
export function isClubUnlocked(): boolean {
  const confirmed = safe(() => document.cookie.split("; ").some((c) => c.startsWith(`${CLUB_CONFIRMED_COOKIE}=`) && c.length > CLUB_CONFIRMED_COOKIE.length + 20), false);
  safe(() => (confirmed ? localStorage.setItem(CONFIRMED_KEY, "1") : localStorage.removeItem(CONFIRMED_KEY)), undefined);
  return confirmed || safe(() => sessionStorage.getItem(SIGNED_IN_KEY) === "1", false);
}

/** unlocked: false until mounted (matches the server HTML), then the device's state; open(): the sign-up. */
export function useSignupWall() {
  const [unlocked, setUnlocked] = useState(false);
  useEffect(() => {
    setUnlocked(isClubUnlocked());
    const on = () => setUnlocked(true);
    window.addEventListener(WALL_UNLOCKED, on);
    return () => window.removeEventListener(WALL_UNLOCKED, on);
  }, []);
  const open = useCallback((o?: { state?: string }) => window.dispatchEvent(new CustomEvent(WALL_OPEN, { detail: o ?? {} })), []);
  return { unlocked, open };
}

/** The panel under the first 3 results: "Sign up free to see all N <noun>." + one red button.
 *  server: the page decided on the server (cookie) what to show, so unlocking reloads it. */
export function SignupWall({ total, noun = "results", state, server = false, className = "" }: { total: number; noun?: string; state?: string; server?: boolean; className?: string }) {
  const { open } = useSignupWall();
  useEffect(() => {
    if (!server) return;
    // Signed in (the wall button found a session): the server shows everything once the page reloads.
    const on = () => window.setTimeout(() => window.location.reload(), 900);
    window.addEventListener(WALL_UNLOCKED, on);
    return () => window.removeEventListener(WALL_UNLOCKED, on);
  }, [server]);
  return (
    <div className={`sw-panel ${className}`} data-signup-wall="">
      <p className="sw-h">Sign up free to see all {total.toLocaleString()} {noun}.</p>
      <button type="button" className="sw-btn" onClick={() => open({ state })}>Sign up free</button>
    </div>
  );
}

const WALL_UI: GuideUi = {
  ...CLUB_UI,
  copy: { ...CLUB_UI.copy, button: "Sign up free", successTitle: "Check your email.", success: "Tap the red Confirm button in our email to see everything. You only do this once on this device." },
};

/** The sign-up dialog for the wall. Mounted in the MyGuestPlayers layout and SiteChrome (only the first one answers). */
export function SignupWallHost() {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<string | undefined>(undefined);
  const [picked, setPicked] = useState("");
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const onOpen = async (e: Event) => {
      e.stopImmediatePropagation(); // a second host on the page stays quiet
      const slug = (e as CustomEvent<{ state?: string }>).detail?.state || "";
      opener.current = (document.activeElement as HTMLElement) ?? null;
      // Signed in: no form, just unlock.
      const user = await fetch("/api/auth/session", { credentials: "same-origin" }).then((r) => r.json()).then((j) => !!j?.user).catch(() => false);
      if (user) {
        safe(() => sessionStorage.setItem(SIGNED_IN_KEY, "1"), undefined);
        window.dispatchEvent(new Event(WALL_UNLOCKED));
        return;
      }
      setPreset(STATE_OPTIONS.some((o) => o.slug === slug) ? slug : undefined);
      setOpen(true);
      track(CLUB_UI.popup, "shown", normalizeGuidePath(window.location.pathname));
    };
    window.addEventListener(WALL_OPEN, onOpen);
    return () => window.removeEventListener(WALL_OPEN, onOpen);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    opener.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { e.stopPropagation(); close(); return; }
    if (e.key !== "Tab" || !dialog.current) return;
    const items = Array.from(dialog.current.querySelectorAll<HTMLElement>("button, input:not([tabindex='-1']), select, a[href]")).filter((el) => !el.hasAttribute("disabled"));
    if (!items.length) return;
    const firstEl = items[0], lastEl = items[items.length - 1];
    if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
  };

  if (!open) return null;
  const o = picked ? stateOf(picked) : undefined;
  return createPortal(
    <div className="gg-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={dialog} className="gg-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown}>
        <button type="button" className="gg-close" onClick={close} aria-label="Close">
          <X size={20} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <div className="gg-body">
          <img className="gg-cover" src={coverFor(WALL_UI, picked)} width={440} height={569} alt="" />
          <div className="gg-text">
            <h2 id={titleId} className="gg-title">Sign up free to see every club, team, tournament and camp.</h2>
            <p className="gg-line">You also get the free {o ? stateLabel(o) : "state"} club guide by email.</p>
            <GuideForm key={preset ?? ""} ui={WALL_UI} via="popup" wall autoFocus initialState={preset} onStateChange={setPicked} />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The form (popup and card). */
function GuideForm({ ui, via, onDone, autoFocus, initialState, onStateChange, wall = false }: { ui: GuideUi; via: "popup" | "card"; onDone?: () => void; autoFocus?: boolean; initialState?: string; onStateChange?: (slug: string) => void; wall?: boolean }) {
  const COPY = ui.copy;
  const id = useId();
  const pathname = usePathname();
  const [first, setFirst] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState(initialState ?? "");
  const [hp, setHp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (autoFocus) firstRef.current?.focus(); }, [autoFocus]);
  // The page's state (/clubs?state=NC, /top-soccer-clubs#north-carolina) when no button picked one.
  useEffect(() => { if (COPY.state && initialState === undefined) { const s = pageState(); if (s) setState((v) => v || s); } }, [COPY.state, initialState]);
  // The popup's headline and cover follow the picked state.
  useEffect(() => { onStateChange?.(state); }, [state, onStateChange]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const addr = email.trim();
    if (!EMAIL_RE.test(addr)) { setError(COPY.badEmail); return; }
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/mgp-guide", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guide: ui.guide, first: first.trim(), email: addr, ...(COPY.state && state ? { state } : {}), website: hp, via, path: normalizeGuidePath(pathname),
          // The wall: also send the confirm email, whose link comes back to this page.
          ...(wall ? { wall: true, ret: window.location.pathname + window.location.search + window.location.hash } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(typeof data.error === "string" ? data.error : COPY.badEmail); return; }
      safe(() => localStorage.setItem(ui.doneKey, "1"), undefined);
      hideFor(ui, 100 * 365 * 86400_000);
      setDone(true);
      onDone?.();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return COPY.successTitle
    ? <div className="gg-success" role="status"><p className="gg-success-h">{COPY.successTitle}</p><p>{COPY.success}</p></div>
    : <p className="gg-success" role="status">{COPY.success}</p>;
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
      {COPY.state && (
        <div className="gg-field">
          <label htmlFor={`${id}-s`}>{COPY.state}</label>
          <select id={`${id}-s`} name="state" autoComplete="address-level1" value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">Choose a state</option>
            {STATE_OPTIONS.map((o) => <option key={o.slug} value={o.slug}>{o.n}</option>)}
          </select>
        </div>
      )}
      {/* Honeypot: hidden from people, bots fill it. */}
      <input className="gg-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />
      {error && <p id={`${id}-err`} className="gg-error" role="alert">{error}</p>}
      <button type="submit" className="mg-btn mg-primary gg-submit" disabled={busy}>{busy ? "Sending…" : COPY.button}</button>
      <p className="gg-small">{COPY.small}</p>
    </form>
  );
}

/** The once-per-visitor popup. Mounted once per layout; does nothing off its guide's pages. */
function GuidePopup({ ui }: { ui: GuideUi }) {
  const COPY = ui.copy;
  const pathname = usePathname();
  const active = ui.isPath(pathname);
  const [open, setOpen] = useState(false);
  /** Set when a state button opened the popup (undefined = the page's own state). */
  const [preset, setPreset] = useState<string | undefined>(undefined);
  const [picked, setPicked] = useState("");
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!active || open) return;
    if (signedUp(ui)) return;
    const until = Number(safe(() => localStorage.getItem(ui.hideKey), null) ?? 0);
    if (Date.now() < until) return;
    let done = false;
    const fire = () => {
      if (done) return;
      if (signedUp(ui)) { done = true; cleanup(); return; }
      if (document.querySelector("[aria-modal='true']")) return; // another dialog is open: try again later
      if (ui.waitWhileTyping && typingInForm()) return; // the visitor is filling in a form: try again later
      done = true;
      cleanup();
      opener.current = (document.activeElement as HTMLElement) ?? null;
      hideFor(ui, DAYS_30);
      setOpen(true);
      track(ui.popup, "shown", normalizeGuidePath(window.location.pathname));
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= 0.5) { pastHalf = true; fire(); }
    };
    const start = Date.now();
    const scrollOnly = !!ui.scrollOnly?.(pathname);
    const timer = scrollOnly ? undefined : window.setTimeout(fire, 20_000);
    // If another dialog was open at 20 s (or the visitor was typing, or scrolled past half while either), try again
    // every few seconds.
    let pastHalf = false;
    const retry = window.setInterval(() => { if (scrollOnly ? pastHalf : Date.now() - start > 20_000) fire(); }, 3000);
    window.addEventListener("scroll", onScroll, { passive: true });
    function cleanup() {
      window.clearTimeout(timer);
      window.clearInterval(retry);
      window.removeEventListener("scroll", onScroll);
    }
    return cleanup;
  }, [active, open, pathname, ui]);

  // A "Get the <State> guide" button: open now (even if closed before), with that state picked.
  useEffect(() => {
    if (!active || !ui.copy.state) return;
    const onOpen = (e: Event) => {
      const slug = (e as CustomEvent<{ state?: string }>).detail?.state || "";
      opener.current = (document.activeElement as HTMLElement) ?? null;
      setPreset(STATE_OPTIONS.some((o) => o.slug === slug) ? slug : "");
      hideFor(ui, DAYS_30); // no second auto-popup after this one
      setOpen(true);
      track(ui.popup, "shown", normalizeGuidePath(window.location.pathname));
    };
    window.addEventListener(CLUB_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CLUB_OPEN_EVENT, onOpen);
  }, [active, ui]);

  const close = useCallback((tracked = true) => {
    setOpen(false);
    if (tracked) track(ui.popup, "closed", normalizeGuidePath(window.location.pathname));
    opener.current?.focus?.();
  }, [ui]);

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
    const items = Array.from(dialog.current.querySelectorAll<HTMLElement>("button, input:not([tabindex='-1']), select, a[href]")).filter((el) => !el.hasAttribute("disabled"));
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
          <img className="gg-cover" src={coverFor(ui, picked)} width={440} height={569} alt="" />
          <div className="gg-text">
            <h2 id={titleId} className="gg-title">{headlineFor(ui, picked)}</h2>
            <p className="gg-line">{COPY.line}</p>
            <GuideForm key={preset ?? ""} ui={ui} via="popup" autoFocus initialState={preset} onStateChange={setPicked} />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Inline "Free guide" card at the end of the guide's pages (MgpPage, SiteChrome). */
function GuideCard({ ui }: { ui: GuideUi }) {
  const COPY = ui.copy;
  const pathname = usePathname();
  const titleId = useId();
  const [picked, setPicked] = useState("");
  if (!ui.isPath(pathname)) return null;
  return (
    <section className="gg-card-wrap" aria-labelledby={titleId}>
      <div className="mg-wrap">
        <div className="gg-card mg-panel">
          <img className="gg-cover gg-cover-card" src={coverFor(ui, picked)} width={440} height={569} alt="" loading="lazy" />
          <div className="gg-text">
            <h2 id={titleId} className="gg-title">{headlineFor(ui, picked)}</h2>
            <p className="gg-line">{COPY.line}</p>
            <GuideForm ui={ui} via="card" onStateChange={setPicked} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Guest play guide: popup (MgpLayout) and card (MgpPage), guest play pages only. */
export const GuestGuidePopup = () => <GuidePopup ui={GUEST_UI} />;
export const GuestGuideCard = () => <GuideCard ui={GUEST_UI} />;
/** Club guide (Find Your Club): popup + card on the club pages (MgpLayout/MgpPage and SiteChrome). */
// Off until all 50 states + DC have their landing page (Neil 2026-12-25 rollout; src/lib/mgp-guide/club/landing.ts).
export const ClubGuidePopup = () => (ALL_GUIDE_STATES_PUBLISHED ? <GuidePopup ui={CLUB_UI} /> : null);
export const ClubGuideCard = () => <GuideCard ui={CLUB_UI} />;
/** "Get the <State> guide (free)." on each state of /top-soccer-clubs: opens the club guide popup with the state picked. */
export function ClubGuideStateButton({ slug, name }: { slug: string; name: string }) {
  return (
    <button type="button" className="mg-btn mg-primary tc-guide-btn" onClick={() => window.dispatchEvent(new CustomEvent(CLUB_OPEN_EVENT, { detail: { state: slug } }))}>
      Get the {name} guide (free).
    </button>
  );
}
/** Futsal guide: popup + card on the futsal pages (SiteChrome). */
export const FutsalGuidePopup = () => <GuidePopup ui={FUTSAL_UI} />;
export const FutsalGuideCard = () => <GuideCard ui={FUTSAL_UI} />;
/** Autocomplete lists (ECNL, Girls Academy, MLS NEXT, N1 club searches): the row after the first 3 matches. */
export function WallRow({ total, onOpen }: { total: number; onOpen: () => void }) {
  return (
    <li className="sw-row" role="presentation" onMouseDown={(e) => e.preventDefault()}>
      <span>Sign up free to see all {total.toLocaleString()} results.</span>
      <button type="button" onClick={onOpen}>Sign up free</button>
    </li>
  );
}

/** Pro/rel ebook page: the red "Get the free ebook" button opens the sign-up dialog (same form and /api/mgp-guide
 *  sign-up as the other guides; email 1 sends the PDF, the summary, the FAQ and the read-online link). */
export function ProRelSignupButton({ className = "", children }: { className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const show = () => {
    opener.current = (document.activeElement as HTMLElement) ?? null;
    setOpen(true);
    track(PROREL_UI.popup, "shown", normalizeGuidePath(window.location.pathname));
  };
  const close = useCallback(() => {
    setOpen(false);
    track(PROREL_UI.popup, "closed", normalizeGuidePath(window.location.pathname));
    opener.current?.focus?.();
  }, []);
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
  return (
    <>
      <button type="button" className={className} onClick={show}>{children}</button>
      {open && createPortal(
        <div className="gg-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div ref={dialog} className="gg-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown}>
            <button type="button" className="gg-close" onClick={close} aria-label="Close">
              <X size={20} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <div className="gg-body">
              <img className="gg-cover" src={PROREL_UI.cover} width={900} height={1200} alt="" />
              <div className="gg-text">
                <h2 id={titleId} className="gg-title">{PROREL_UI.copy.headline}</h2>
                <p className="gg-line">{PROREL_UI.copy.line}</p>
                <GuideForm ui={PROREL_UI} via="popup" autoFocus />
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
