"use client";
// "Find my best fit" wizard (Neil 2026-12-24) on every MyGuestPlayers reference guide. Optional for
// visitors: a short strip near the top ("Find the right team/college" + button, no question count,
// Neil 2026-12-24) opens it, and it pops up once per visit after ~20 s or 40% scroll
// (phones: only after scrolling). Closing hides it for the visit and for 7 days. One question per
// screen like the Plan Wizard; the last answer opens the results page (/best-fit?...).
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { BIRTH_YEARS, CA_PROVINCES, GRAD_YEARS, GUIDES, US_STATES, answersQuery, bfHeadline, bfHeadlineLong, isState, isZip, travelOf, uAge, type Answers, type Gender, type Opt, type Step, type Travel } from "@/lib/best-fit/shared";
import { ArrowRight, Award, BookOpen, Calendar, CalendarDays, Car, ChevronLeft, ChevronRight, CircleCheck, Compass, Earth, Flower2, Globe, GraduationCap, HeartHandshake, House, Info, Infinity as InfinityIcon, Leaf, Map as MapIcon, MapPin, Medal, Pencil, Plane, Route, School, Shield, ShieldCheck, Shirt, Smile, Snowflake, Star, Sun, Timer, TrendingUp, Trophy, Users, Wallet, X, type LucideIcon } from "lucide-react";
import { isEbookPopupPath } from "@/lib/mgp-guide/routes";
import "./best-fit.css";

/** Lucide icons named by Opt.ic in shared.ts (designs 03-14). */
const ICONS: Record<string, LucideIcon> = { Award, BookOpen, Car, Compass, Earth, Globe, GraduationCap, HeartHandshake, House, Map: MapIcon, MapPin, Medal, Plane, Route, School, Shield, ShieldCheck, Smile, Star, Timer, TrendingUp, Trophy, Users, Wallet };
const SEASON: Record<string, { I: LucideIcon; c: string }> = {
  spring: { I: Flower2, c: "bfz-ic-green" }, summer: { I: Sun, c: "bfz-ic-amber" }, fall: { I: Leaf, c: "bfz-ic-red" }, winter: { I: Snowflake, c: "bfz-ic-blue" },
};
function optIcon(step: Step, o: Opt, k: number, n: number): LucideIcon | null {
  if (step === "by") return null;
  if (o.ic && ICONS[o.ic]) return ICONS[o.ic];
  if (step === "g") return o.v === "both" ? Users : Shirt;
  if (step === "wh") return o.v === "any" ? InfinityIcon : o.v === "holiday" ? CalendarDays : Calendar;
  if (o.v === "any") return Compass;
  if (step === "lvl") return k === 0 ? Trophy : k === 1 ? Medal : k === n - 1 ? Compass : Shield;
  return Star;
}

const SHOWN = "bf-shown"; // sessionStorage: popped up (or opened) this visit
const CLOSED = "bf-closed"; // localStorage: closed at (ms); no popup for 7 days
const WEEK = 7 * 86400_000;

type Props = {
  guide: string;
  /** Page slug, kept in the results URL for "Back to the guide". */
  from?: string;
  defaultG?: Gender;
  /** "strip": the bar near the top of a guide (with the auto popup). "button": just the button (results page). */
  variant?: "strip" | "button";
  label?: string;
  initial?: Partial<Answers>;
  /** Small line above the first question, e.g. "ECNL girls clubs" (defaults to the guide name). */
  guideLabel?: string;
};

function resultsPath() {
  return typeof window !== "undefined" && window.location.pathname.startsWith("/mgp/") ? "/mgp/best-fit" : "/best-fit";
}

function safe<T>(fn: () => T, fallback: T): T {
  try { return fn(); } catch { return fallback; }
}

export function BestFit({ guide, from, defaultG, variant = "strip", label, initial, guideLabel }: Props) {
  const ui = GUIDES[guide];
  const [open, setOpen] = useState(false);
  const [auto, setAuto] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  const show = useCallback((isAuto: boolean) => {
    opener.current = (document.activeElement as HTMLElement) ?? null;
    safe(() => sessionStorage.setItem(SHOWN, "1"), undefined);
    setAuto(isAuto);
    setOpen(true);
  }, []);

  const close = useCallback((remember: boolean) => {
    setOpen(false);
    if (remember) safe(() => localStorage.setItem(CLOSED, String(Date.now())), undefined);
    opener.current?.focus?.();
  }, []);

  // The once-per-visit popup.
  useEffect(() => {
    if (variant !== "strip") return;
    // Guest play and club pages show a free-guide popup instead (Neil 2026-12-25); best fit stays as its in-page card.
    if (isEbookPopupPath(window.location.pathname)) return;
    const seen = safe(() => sessionStorage.getItem(SHOWN) === "1", true);
    const closedAt = Number(safe(() => localStorage.getItem(CLOSED), null) ?? 0);
    if (seen || Date.now() - closedAt < WEEK) return;
    const phone = window.matchMedia("(max-width: 640px)").matches;
    let done = false;
    const fire = () => {
      if (done || document.querySelector("[aria-modal='true']")) return;
      done = true;
      cleanup();
      show(true);
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= 0.4) fire();
    };
    // Desktop: 20 s or 40% scroll. Phone: after the visitor has scrolled (40%, or 20 s once they've started).
    let scrolled = false;
    const start = Date.now();
    const onFirstScroll = () => { scrolled = true; };
    const timer = window.setTimeout(() => { if (!phone || scrolled) fire(); }, 20_000);
    const late = phone ? window.setInterval(() => { if (scrolled && Date.now() - start > 20_000) fire(); }, 2000) : 0;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onFirstScroll, { passive: true, once: true });
    function cleanup() {
      window.clearTimeout(timer);
      if (late) window.clearInterval(late);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onFirstScroll);
    }
    return cleanup;
  }, [variant, show]);

  // "Before we dive in" cards in the article (data-bf-open) open the same popup.
  useEffect(() => {
    if (variant !== "strip") return;
    const onClick = (e: MouseEvent) => {
      const t = (e.target as Element | null)?.closest?.("[data-bf-open]");
      if (!t) return;
      e.preventDefault();
      (t as HTMLElement).focus?.();
      show(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [variant, show]);

  if (!ui) return null;
  const button = (
    <button type="button" className={`bfz-open${label === "Change my answers" ? " bfz-change" : ""}`} onClick={() => show(false)} aria-haspopup="dialog">
      {variant === "button" && label === "Change my answers" && <Pencil size={16} strokeWidth={2.2} aria-hidden="true" />}
      {label ?? "Find my best fit"}
    </button>
  );
  return (
    <>
      {variant === "strip" ? (
        <div className="bfz bfz-strip">
          <div className="bfz-strip-in">
            <p><b><span className="bf-hl-d">{bfHeadlineLong(guide)}</span><span className="bf-hl-m">{bfHeadline(guide)}</span></b></p>
            {button}
          </div>
        </div>
      ) : (
        <span className="bfz bfz-inline">{button}</span>
      )}
      {/* Portal: above the page's own fixed layers (help bubble, header). */}
      {open && createPortal(<Wizard guide={guide} from={from} defaultG={defaultG} initial={initial} guideLabel={guideLabel ?? (guide === "ecnl" && defaultG ? `ECNL ${defaultG} clubs` : undefined)} onClose={() => close(auto)} />, document.body)}
    </>
  );
}

function Wizard({ guide, from, defaultG, initial, guideLabel, onClose }: { guide: string; from?: string; defaultG?: Gender; initial?: Partial<Answers>; guideLabel?: string; onClose: () => void }) {
  const ui = GUIDES[guide];
  const steps: Step[] = ui.steps;
  const travel = travelOf(ui);
  const [i, setI] = useState(0);
  const [a, setA] = useState<Partial<Answers>>({ g: ui.fixedG ?? initial?.g ?? defaultG, ...initial });
  const [zip, setZip] = useState(initial?.loc && isZip(initial.loc) ? initial.loc : "");
  const [st, setSt] = useState(initial?.loc && isState(initial.loc) ? initial.loc : "");
  const [going, setGoing] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = steps[i];
  const counted = steps.filter((x) => x !== ui.optional);
  const isOptional = step === ui.optional;

  // Focus the question on every step; lock the page scroll while open.
  useEffect(() => { heading.current?.focus(); }, [i]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const finish = (all: Partial<Answers>) => {
    setGoing(true);
    const full: Answers = { g: (ui.fixedG ?? all.g) as Gender, by: all.by ?? 0, loc: all.loc as string, lvl: all.lvl as string, tr: (all.tr ?? "any") as Travel, pr: all.pr, wh: all.wh };
    window.location.assign(`${resultsPath()}?${answersQuery(guide, full, from)}`);
  };
  const choose = (patch: Partial<Answers>) => {
    const next = { ...a, ...patch };
    setA(next);
    if (i + 1 < steps.length) setI(i + 1);
    else finish(next);
  };

  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
    if (e.key !== "Tab" || !box.current) return;
    const f = Array.from(box.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, select, [tabindex='0']"));
    if (f.length === 0) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const tiles = (opts: Opt[], cur: string | number | undefined, pickV: (v: string) => void) => (
    <div className="bfz-rows">
      {opts.map((o, k) => {
        const on = cur !== undefined && String(cur) === o.v;
        const I = optIcon(step, o, k, opts.length);
        return (
          <button key={o.v} type="button" className="bfz-row" aria-pressed={on} onClick={() => pickV(o.v)}>
            {I && <span className="bfz-ic" aria-hidden="true"><I size={22} strokeWidth={1.9} /></span>}
            <span className="bfz-row-t"><b>{o.label}</b>{o.sub && <span>{o.sub}</span>}</span>
            {on ? <CircleCheck className="bfz-check" size={24} aria-hidden="true" /> : <ChevronRight className="bfz-chev" size={18} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
  /** Tournaments "when": four season cards, then full-width rows (design 06-tournaments-when). */
  const seasons = (opts: Opt[], cur: string | undefined, pickV: (v: string) => void) => {
    const cards = opts.filter((o) => SEASON[o.v]);
    const rest = opts.filter((o) => !SEASON[o.v]);
    return (
      <>
        <div className="bfz-cards">
          {cards.map((o) => {
            const { I, c } = SEASON[o.v];
            return (
              <button key={o.v} type="button" className="bfz-card" aria-pressed={cur === o.v} onClick={() => pickV(o.v)}>
                <span className={`bfz-ic ${c}`} aria-hidden="true"><I size={22} strokeWidth={1.9} /></span>
                <b>{o.label}</b>{o.sub && <span>{o.sub}</span>}
              </button>
            );
          })}
        </div>
        {rest.length > 0 && <div style={{ marginTop: 10 }}>{tiles(rest, cur, pickV)}</div>}
      </>
    );
  };

  const locValue = isZip(zip) ? zip : st;
  const titles: Record<Step, string> = {
    g: ui.gender?.title ?? "Boys or girls?",
    by: ui.age?.title ?? "What year was your player born?",
    loc: ui.locQ?.title ?? "Where do you live?",
    lvl: ui.level.title,
    pr: ui.pr?.title ?? "",
    wh: ui.wh?.title ?? "",
    tr: travel?.title ?? "How far will you travel?",
  };

  return (
    <div className="bfz bfz-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bfz-modal" role="dialog" aria-modal="true" aria-labelledby="bfz-q" ref={box} onKeyDown={onKey}>
        <span className="bfz-grab" aria-hidden="true" />
        <div className="bfz-top">
          <span className="bfz-kicker">Find my best fit</span>
          <button type="button" className="bfz-x" aria-label="Close" onClick={() => onClose()}><X size={18} strokeWidth={2.2} /></button>
        </div>
        <div className="bfz-dots" aria-hidden="true">
          {counted.map((s, k) => <span key={s} className={k < i || isOptional ? "done" : k === i ? "on" : ""} />)}
        </div>
        <div className="bfz-sub">
          {i > 0 ? <button type="button" className="bfz-backbtn" onClick={() => setI(i - 1)}><ChevronLeft size={16} strokeWidth={2.4} aria-hidden="true" />Back</button> : <span>{guideLabel ?? ui.label ?? ui.name}</span>}
          <span>{isOptional ? "Optional" : `Question ${i + 1} of ${counted.length}`}</span>
        </div>
        <h2 id="bfz-q" ref={heading} tabIndex={-1}>{titles[step]}</h2>

        {step === "g" && tiles([...(ui.gender?.boysFirst ? [{ v: "boys", label: ui.gender.boys }, { v: "girls", label: ui.gender.girls }] : [{ v: "girls", label: ui.gender?.girls ?? "Girls" }, { v: "boys", label: ui.gender?.boys ?? "Boys" }]), ...(ui.gender?.both ? [{ v: "both", ...ui.gender.both }] : [])], a.g, (v) => choose({ g: v as Gender }))}
        {step === "g" && ui.gender?.note && <p className="bfz-info"><Info size={20} strokeWidth={1.9} aria-hidden="true" />{ui.gender.note}</p>}
        {step === "by" && ui.age?.kind === "grad" && tiles(GRAD_YEARS.map((x) => ({ v: String(x.y), label: String(x.y), sub: x.sub })), a.by, (v) => choose({ by: Number(v) }))}
        {step === "by" && ui.age?.kind !== "grad" && (
          <div className="bfz-years">
            {(ui.age?.tiles === "u" ? [...BIRTH_YEARS].reverse() : BIRTH_YEARS).map((y) => (
              <button key={y} type="button" className="bfz-year" aria-pressed={a.by === y} onClick={() => choose({ by: y })}>
                {ui.age?.tiles === "u" ? <><b>U{uAge(y)}</b><span>{y}</span></> : <><b>{y}</b><span>U{uAge(y)}</span></>}
              </button>
            ))}
          </div>
        )}
        {step === "by" && ui.age?.note && <p className="bfz-info"><Info size={20} strokeWidth={1.9} aria-hidden="true" />{ui.age.note}</p>}
        {step === "loc" && ui.loc === "canada" && (
          <div className="bfz-years bfz-provs">
            {CA_PROVINCES.map(([c, n]) => (
              <button key={c} type="button" className="bfz-year" aria-pressed={a.loc === c} onClick={() => choose({ loc: c })}><b>{c}</b><span>{n}</span></button>
            ))}
            <button type="button" className="bfz-year bfz-wide" aria-pressed={a.loc === "US"} onClick={() => choose({ loc: "US" })}><b>I live in the US</b></button>
          </div>
        )}
        {step === "loc" && ui.loc !== "canada" && (
          <form className="bfz-loc" onSubmit={(e) => { e.preventDefault(); if (locValue) choose({ loc: locValue }); }}>
            <label htmlFor="bfz-zip">Zip code <span className="bfz-hint">(best: we measure the drive)</span></label>
            <div className="bfz-inwrap">
              <MapPin size={20} strokeWidth={2} aria-hidden="true" />
              <input id="bfz-zip" inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="e.g. 27519" value={zip}
                onChange={(e) => { setZip(e.target.value.replace(/\D/g, "").slice(0, 5)); if (e.target.value) setSt(""); }} />
            </div>
            <div className="bfz-or"><span>or</span></div>
            <label htmlFor="bfz-st">Choose your state</label>
            <select id="bfz-st" value={st} onChange={(e) => { setSt(e.target.value); if (e.target.value) setZip(""); }}>
              <option value="">State…</option>
              {US_STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
            {ui.locQ?.note && <p className="bfz-info"><Info size={20} strokeWidth={1.9} aria-hidden="true" />{ui.locQ.note}</p>}
            <button type="submit" className="bfz-next" disabled={!locValue}>Next <ArrowRight size={20} strokeWidth={2.2} aria-hidden="true" /></button>
          </form>
        )}
        {step === "lvl" && tiles(ui.level.opts, a.lvl, (v) => choose({ lvl: v }))}
        {step === "pr" && ui.pr && tiles(ui.pr.opts, a.pr, (v) => choose({ pr: v }))}
        {step === "wh" && ui.wh && seasons(ui.wh.opts, a.wh, (v) => choose({ wh: v }))}
        {step === "tr" && travel && tiles(travel.opts.filter((o) => (o.v !== "abroad" || a.lvl === "intl" || a.lvl === "any") && (ui.loc !== "canada" || a.loc !== "US" || o.v === "any")), a.tr, (v) => choose({ tr: v as Travel }))}

        {going && <p className="bfz-going" role="status">Finding your matches…</p>}
        <button type="button" className="bfz-no" onClick={() => onClose()}>No thanks</button>
      </div>
    </div>
  );
}
