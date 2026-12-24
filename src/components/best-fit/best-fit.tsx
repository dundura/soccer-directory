"use client";
// "Find my best fit" wizard (Neil 2026-12-24) on every MyGuestPlayers reference guide. Optional for
// visitors: a strip near the top opens it, and it pops up once per visit after ~20 s or 40% scroll
// (phones: only after scrolling). Closing hides it for the visit and for 7 days. One question per
// screen like the Plan Wizard; the last answer opens the results page (/best-fit?...).
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { BIRTH_YEARS, GUIDES, TRAVEL_OPTS, US_STATES, answersQuery, isState, isZip, uAge, type Answers, type Gender, type Opt, type Travel } from "@/lib/best-fit/shared";
import "./best-fit.css";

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
};

type Step = "g" | "by" | "loc" | "lvl" | "tr";

function resultsPath() {
  return typeof window !== "undefined" && window.location.pathname.startsWith("/mgp/") ? "/mgp/best-fit" : "/best-fit";
}

function safe<T>(fn: () => T, fallback: T): T {
  try { return fn(); } catch { return fallback; }
}

export function BestFit({ guide, from, defaultG, variant = "strip", label, initial }: Props) {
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

  if (!ui) return null;
  const button = (
    <button type="button" className="bfz-open" onClick={() => show(false)} aria-haspopup="dialog">
      {label ?? "Find my best fit"}
    </button>
  );
  return (
    <>
      {variant === "strip" ? (
        <div className="bfz bfz-strip">
          <div className="bfz-strip-in">
            <p><b>Which {ui.noun} fit your player?</b> <span>Answer {ui.travel ? 5 : 4} quick questions and see your top matches.</span></p>
            {button}
          </div>
        </div>
      ) : (
        <span className="bfz">{button}</span>
      )}
      {/* Portal: above the page's own fixed layers (help bubble, header). */}
      {open && createPortal(<Wizard guide={guide} from={from} defaultG={defaultG} initial={initial} onClose={() => close(auto)} />, document.body)}
    </>
  );
}

function Wizard({ guide, from, defaultG, initial, onClose }: { guide: string; from?: string; defaultG?: Gender; initial?: Partial<Answers>; onClose: () => void }) {
  const ui = GUIDES[guide];
  const steps: Step[] = ui.travel ? ["g", "by", "loc", "lvl", "tr"] : ["g", "by", "loc", "lvl"];
  const [i, setI] = useState(0);
  const [a, setA] = useState<Partial<Answers>>({ g: initial?.g ?? defaultG, ...initial });
  const [zip, setZip] = useState(initial?.loc && isZip(initial.loc) ? initial.loc : "");
  const [st, setSt] = useState(initial?.loc && isState(initial.loc) ? initial.loc : "");
  const [going, setGoing] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = steps[i];

  // Focus the question on every step; lock the page scroll while open.
  useEffect(() => { heading.current?.focus(); }, [i]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const finish = (all: Partial<Answers>) => {
    setGoing(true);
    const full: Answers = { g: all.g as Gender, by: all.by as number, loc: all.loc as string, lvl: all.lvl as string, tr: (all.tr ?? "any") as Travel };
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

  const tiles = (opts: Opt[], cur: string | number | undefined, pickV: (v: string) => void, cols = 1) => (
    <div className={`bfz-tiles bfz-cols${cols}`}>
      {opts.map((o) => (
        <button key={o.v} type="button" className="bfz-tile" aria-pressed={String(cur) === o.v} onClick={() => pickV(o.v)}>
          <b>{o.label}</b>{o.sub && <span>{o.sub}</span>}
        </button>
      ))}
    </div>
  );

  const locValue = isZip(zip) ? zip : st;
  const titles: Record<Step, string> = {
    g: "Boys or girls?",
    by: "What year was your player born?",
    loc: "Where do you live?",
    lvl: ui.level.title,
    tr: "How far will you travel?",
  };

  return (
    <div className="bfz bfz-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bfz-modal" role="dialog" aria-modal="true" aria-labelledby="bfz-q" ref={box} onKeyDown={onKey}>
        <div className="bfz-top">
          {i > 0 ? (
            <button type="button" className="bfz-backbtn" onClick={() => setI(i - 1)}>‹ Back</button>
          ) : <span className="bfz-kicker">Find my best fit</span>}
          <button type="button" className="bfz-x" aria-label="Close" onClick={() => onClose()}>×</button>
        </div>
        <div className="bfz-dots" aria-label={`Question ${i + 1} of ${steps.length}`} role="img">
          {steps.map((s, k) => <span key={s} className={k < i ? "done" : k === i ? "on" : ""} />)}
        </div>
        <h2 id="bfz-q" ref={heading} tabIndex={-1}>{titles[step]}</h2>

        {step === "g" && tiles([{ v: "girls", label: "Girls" }, { v: "boys", label: "Boys" }], a.g, (v) => choose({ g: v as Gender }), 2)}
        {step === "by" && (
          <div className="bfz-tiles bfz-cols3">
            {BIRTH_YEARS.map((y) => (
              <button key={y} type="button" className="bfz-tile bfz-year" aria-pressed={a.by === y} onClick={() => choose({ by: y })}>
                <b>{y}</b><span>U{uAge(y)}</span>
              </button>
            ))}
          </div>
        )}
        {step === "loc" && (
          <form className="bfz-loc" onSubmit={(e) => { e.preventDefault(); if (locValue) choose({ loc: locValue }); }}>
            <label htmlFor="bfz-zip">Zip code <span className="bfz-hint">(best: we measure the drive)</span></label>
            <input id="bfz-zip" inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="e.g. 27519" value={zip}
              onChange={(e) => { setZip(e.target.value.replace(/\D/g, "").slice(0, 5)); if (e.target.value) setSt(""); }} />
            <div className="bfz-or"><span>or</span></div>
            <label htmlFor="bfz-st">Choose your state</label>
            <select id="bfz-st" value={st} onChange={(e) => { setSt(e.target.value); if (e.target.value) setZip(""); }}>
              <option value="">State…</option>
              {US_STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
            <button type="submit" className="bfz-next" disabled={!locValue}>Next</button>
          </form>
        )}
        {step === "lvl" && tiles(ui.level.opts, a.lvl, (v) => choose({ lvl: v }))}
        {step === "tr" && tiles(TRAVEL_OPTS, a.tr, (v) => choose({ tr: v as Travel }))}

        {going && <p className="bfz-going" role="status">Finding your matches…</p>}
        {i === 0 && <button type="button" className="bfz-no" onClick={() => onClose()}>No thanks</button>}
      </div>
    </div>
  );
}
