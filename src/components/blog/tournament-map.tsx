"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { TournamentDot } from "@/data/tournaments";
import { TournamentLogo } from "./tournament-logo";
import "./ecnl-map.css";
import "./tournament.css";

// Tournament map on the youth tournaments pillar (Neil 2026-12-24), same approach as the ECNL club map:
// a static US map (Albers USA, 975x610, positions computed offline) with one dot per US event. Tap a dot
// for the event card. Filter by type or month. One tab stop: arrow keys move between events (west to east).
const W = 975;
const H = 610;
const CARD_W = 290;
const NEAR_PX = 16;
const BIG = new Set(["National championship", "Regional championship", "College showcase", "Elite league event"]);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function kind(t: string) {
  return BIG.has(t) ? " em-top" : t === "State cup" ? " tm-cup" : "";
}

export function TournamentMap({ dots, types }: { dots: TournamentDot[]; types: string[] }) {
  const [type, setType] = useState("");
  const [month, setMonth] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState(dots[0]?.s ?? "");
  const [width, setWidth] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const shown = useMemo(
    () => dots.filter((d) => (!type || d.t === type) && (!month || d.m.includes(month))).sort((a, b) => a.x - b.x),
    [dots, type, month],
  );
  const bySlug = useMemo(() => new Map(dots.map((d) => [d.s, d])), [dots]);
  const dot = open ? bySlug.get(open) ?? null : null;

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (open && !shown.some((d) => d.s === open)) setOpen(null);
    if (!shown.some((d) => d.s === active) && shown[0]) setActive(shown[0].s);
  }, [shown, open, active]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (mapRef.current && !mapRef.current.closest(".em")?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const scale = width ? width / W : 1;
  const below = width > 0 && width < 600;
  const nearby = dot ? shown.filter((d) => d.s !== dot.s && Math.hypot(d.x - dot.x, d.y - dot.y) * scale < NEAR_PX) : [];

  const focusDot = (s: string) => { setActive(s); refs.current.get(s)?.focus(); };
  const choose = (s: string) => { setActive(s); setOpen((o) => (o === s ? null : s)); };
  const onKey = (e: React.KeyboardEvent) => {
    const i = shown.findIndex((d) => d.s === active);
    let j = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(shown.length - 1, i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(0, i - 1);
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = shown.length - 1;
    else if (e.key === "Escape" && open) { e.preventDefault(); setOpen(null); return; }
    if (j >= 0 && shown[j]) {
      e.preventDefault();
      focusDot(shown[j].s);
      if (open) setOpen(shown[j].s);
    }
  };

  let cardStyle: React.CSSProperties | undefined;
  if (dot && !below && width) {
    const px = dot.x * scale;
    const py = dot.y * scale;
    const left = Math.max(8, Math.min(width - CARD_W - 8, px - CARD_W / 2));
    const h = H * scale;
    cardStyle = py > h / 2 ? { left, bottom: h - py + 16 } : { left, top: py + 16 };
  }

  return (
    <section className="em" aria-labelledby="tm-title">
      <div className="em-head">
        <h2 id="tm-title" className="em-title">Map of US youth soccer tournaments</h2>
        <div className="tm-filters">
          <label className="em-filter">
            <span>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All types ({dots.length})</option>
              {types.map((t) => (<option key={t} value={t}>{t}</option>))}
            </select>
          </label>
          <label className="em-filter">
            <span>Month</span>
            <select value={month} onChange={(e) => setMonth(e.target.value)}>
              <option value="">Any month</option>
              {MONTHS.map((m) => (<option key={m} value={m}>{m}</option>))}
            </select>
          </label>
        </div>
      </div>
      <div className="em-map" ref={mapRef} onClick={(e) => { if (!(e.target as HTMLElement).closest("button, .em-card")) setOpen(null); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="em-us" src="/ecnl-map/us-states.svg" alt="" aria-hidden="true" width={W} height={H} decoding="async" />
        <div className="em-dots" role="group" aria-label="US youth soccer tournaments on a map. Use the arrow keys to move between events, Enter to open one." onKeyDown={onKey}>
          {shown.map((d) => (
            <button
              key={d.s}
              type="button"
              ref={(el) => { if (el) refs.current.set(d.s, el); else refs.current.delete(d.s); }}
              className={`em-dot${kind(d.t)}${open === d.s ? " em-on" : ""}`}
              style={{ left: `${(d.x / W) * 100}%`, top: `${(d.y / H) * 100}%` }}
              tabIndex={d.s === active ? 0 : -1}
              aria-label={`${d.n}, ${d.l}`}
              aria-expanded={open === d.s}
              aria-controls="tm-card"
              onClick={() => choose(d.s)}
              onFocus={() => setActive(d.s)}
            />
          ))}
        </div>
        {dot && !below && <Card dot={dot} nearby={nearby} style={cardStyle} onPick={(s) => { setOpen(s); focusDot(s); }} onClose={() => { setOpen(null); refs.current.get(dot.s)?.focus(); }} />}
      </div>
      {dot && below && <Card dot={dot} nearby={nearby} below onPick={(s) => { setOpen(s); focusDot(s); }} onClose={() => { setOpen(null); refs.current.get(dot.s)?.focus(); }} />}
      <p className="em-key">
        <span><i className="em-k em-top" aria-hidden="true" />National events + showcases</span>
        <span><i className="em-k" aria-hidden="true" />Club tournaments</span>
        <span><i className="em-k tm-cup" aria-hidden="true" />State cups</span>
        <span className="em-tip">{shown.length} shown · {below ? "Tap" : "Click"} a dot.</span>
      </p>
    </section>
  );
}

function Card({ dot, nearby, style, below, onPick, onClose }: {
  dot: TournamentDot;
  nearby: TournamentDot[];
  style?: React.CSSProperties;
  below?: boolean;
  onPick: (s: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!below || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 0) ref.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [below, dot.s]);
  return (
    <div id="tm-card" ref={ref} className={`em-card${below ? " em-below" : ""}`} style={style} role="region" aria-live="polite" aria-label={`${dot.n} details`}>
      <button type="button" className="em-x" aria-label="Close" onClick={onClose}>×</button>
      <div className="tm-cardhead">
        <TournamentLogo src={dot.lg} name={dot.n} size={48} />
        <div>
          <p className="em-rank">{dot.t}</p>
          <p className="em-name">{dot.n}</p>
        </div>
      </div>
      <p className="em-meta">{dot.l}<br />{dot.d || (dot.m ? `Usually ${dot.m}` : "Dates not published yet")}</p>
      <p className="em-links"><a href={`/youth-tournaments/${dot.s}`}>Tournament page ›</a></p>
      {nearby.length > 0 && (
        <div className="em-near">
          <p>Nearby:</p>
          <ul>
            {nearby.slice(0, 8).map((d) => (
              <li key={d.s}><button type="button" onClick={() => onPick(d.s)}><TournamentLogo src={d.lg} name={d.n} size={20} />{d.n}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** International events as a small world list, grouped by country (under the US map). */
export function TournamentWorldList({ rows }: { rows: { s: string; n: string; c: string; co: string; m: string; lg: string }[] }) {
  const groups = new Map<string, typeof rows>();
  for (const r of rows) groups.set(r.co, [...(groups.get(r.co) ?? []), r]);
  const list = [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  return (
    <details className="tm-world">
      <summary>
        <span className="em-title">Outside the US: {rows.length} international tournaments</span>
        <small>{list.length} countries · show the list</small>
      </summary>
      <div className="tm-world-grid">
        {list.map(([co, items]) => (
          <div key={co} className="tm-country">
            <p className="tm-co">{co} <small>{items.length}</small></p>
            <ul>
              {items.map((r) => (
                <li key={r.s}><TournamentLogo src={r.lg} name={r.n} size={22} /><a href={`/youth-tournaments/${r.s}`}>{r.n}</a> <small>{[r.c, r.m].filter(Boolean).join(" · ")}</small></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
