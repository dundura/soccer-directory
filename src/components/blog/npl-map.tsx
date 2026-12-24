"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { NPL_CLUBS, NPL_LEAGUES, SNM_TEAM, nplClubAnchor, type NplClub } from "@/data/npl";
import "./ecnl-map.css";

// NPL club map (Neil 2026-12-24), same approach as the ECNL map: one dot per club with a published
// city (Albers USA, 975x610, positions computed offline); tap a dot to see the club. Red dots reached
// the 2026 NPL Finals. A league filter; on a league page the map opens on that league.
const W = 975;
const H = 610;
const CARD_W = 290;
const NEAR_PX = 18;
const LG = new Map(NPL_LEAGUES.map((l) => [l.slug, l]));

type Dot = NplClub & { i: number; x: number; y: number };
const DOTS: Dot[] = NPL_CLUBS.map((c, i) => ({ ...c, i })).filter((c): c is Dot => c.x != null && c.y != null);

export function NplMap({ league = "", title }: { league?: string; title?: string }) {
  const [lg, setLg] = useState(league);
  const [open, setOpen] = useState<number | null>(null);
  const [width, setWidth] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);
  const dots = useRef(new Map<number, HTMLButtonElement>());

  const shown = useMemo(() => DOTS.filter((c) => !lg || c.lg === lg).sort((a, b) => a.n.localeCompare(b.n)), [lg]);
  const [active, setActive] = useState(shown[0]?.i ?? 0);
  const byI = useMemo(() => new Map(DOTS.map((c) => [c.i, c])), []);
  const club = open != null ? byI.get(open) ?? null : null;
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    DOTS.forEach((c) => m.set(c.lg, (m.get(c.lg) ?? 0) + 1));
    return m;
  }, []);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (open != null && !shown.some((c) => c.i === open)) setOpen(null);
    if (!shown.some((c) => c.i === active) && shown[0]) setActive(shown[0].i);
  }, [shown, open, active]);

  useEffect(() => {
    if (open == null) return;
    const onDown = (e: PointerEvent) => {
      if (mapRef.current && !mapRef.current.closest(".em")?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const scale = width ? width / W : 1;
  const below = width > 0 && width < 600;
  const nearby = club ? shown.filter((c) => c.i !== club.i && Math.hypot(c.x - club.x, c.y - club.y) * scale < NEAR_PX) : [];

  const focusDot = (i: number) => { setActive(i); dots.current.get(i)?.focus(); };
  const choose = (i: number) => { setActive(i); setOpen((o) => (o === i ? null : i)); };
  const onKey = (e: React.KeyboardEvent) => {
    const k = shown.findIndex((c) => c.i === active);
    let j = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(shown.length - 1, k + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(0, k - 1);
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = shown.length - 1;
    else if (e.key === "Escape" && open != null) { e.preventDefault(); setOpen(null); return; }
    if (j >= 0 && shown[j]) {
      e.preventDefault();
      focusDot(shown[j].i);
      if (open != null) setOpen(shown[j].i);
    }
  };

  let cardStyle: React.CSSProperties | undefined;
  if (club && !below && width) {
    const px = club.x * scale;
    const py = club.y * scale;
    const left = Math.max(8, Math.min(width - CARD_W - 8, px - CARD_W / 2));
    const h = H * scale;
    cardStyle = py > h / 2 ? { left, bottom: h - py + 16 } : { left, top: py + 16 };
  }
  const finalists = shown.filter((c) => c.ft > 0).length;

  return (
    <section className="em" aria-labelledby="em-title">
      <div className="em-head">
        <h2 id="em-title" className="em-title">{title ?? "Map of N1 clubs (formerly NPL)"}</h2>
        <label className="em-filter">
          <span>League</span>
          <select value={lg} onChange={(e) => setLg(e.target.value)}>
            <option value="">All leagues ({DOTS.length})</option>
            {NPL_LEAGUES.filter((l) => counts.get(l.slug)).map((l) => (
              <option key={l.slug} value={l.slug}>{l.short} ({counts.get(l.slug)})</option>
            ))}
          </select>
        </label>
      </div>
      <div className="em-map" ref={mapRef} onClick={(e) => { if (!(e.target as HTMLElement).closest("button, .em-card")) setOpen(null); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="em-us" src="/ecnl-map/us-states.svg" alt="" aria-hidden="true" width={W} height={H} decoding="async" />
        <div className="em-dots" role="group" aria-label="N1 clubs (formerly NPL) on a US map. Use the arrow keys to move between clubs, Enter to open one." onKeyDown={onKey}>
          {shown.map((c) => (
            <button
              key={c.i}
              type="button"
              ref={(el) => { if (el) dots.current.set(c.i, el); else dots.current.delete(c.i); }}
              className={`em-dot${c.ft > 0 ? " em-top" : ""}${open === c.i ? " em-on" : ""}`}
              style={{ left: `${(c.x / W) * 100}%`, top: `${(c.y / H) * 100}%` }}
              tabIndex={c.i === active ? 0 : -1}
              aria-label={`${c.n}, ${c.l}`}
              aria-expanded={open === c.i}
              aria-controls="em-card"
              onClick={() => choose(c.i)}
              onFocus={() => setActive(c.i)}
            />
          ))}
        </div>
        {club && !below && <Card club={club} nearby={nearby} style={cardStyle} onPick={(i) => { setOpen(i); focusDot(i); }} onClose={() => { setOpen(null); dots.current.get(club.i)?.focus(); }} />}
      </div>
      {club && below && <Card club={club} nearby={nearby} below onPick={(i) => { setOpen(i); focusDot(i); }} onClose={() => { setOpen(null); dots.current.get(club.i)?.focus(); }} />}
      <p className="em-key">
        <span><i className="em-k em-top" aria-hidden="true" />Reached the 2026 NPL Finals ({finalists})</span>
        <span><i className="em-k" aria-hidden="true" />Other clubs ({shown.length - finalists})</span>
        <span className="em-tip">{below ? "Tap" : "Click"} a dot to see the club.</span>
      </p>
    </section>
  );
}

function Card({ club, nearby, style, below, onPick, onClose }: {
  club: Dot;
  nearby: Dot[];
  style?: React.CSSProperties;
  below?: boolean;
  onPick: (i: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!below || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 0) ref.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [below, club.i]);
  const lg = LG.get(club.lg);
  return (
    <div id="em-card" ref={ref} className={`em-card${below ? " em-below" : ""}`} style={style} role="region" aria-live="polite" aria-label={`${club.n} details`}>
      <button type="button" className="em-x" aria-label="Close" onClick={onClose}>×</button>
      <p className="em-rank">{lg?.short ?? ""}</p>
      <p className="em-name">{club.n}</p>
      <p className="em-meta">
        {club.l}
        {club.ft > 0 && <><br />2026 NPL Finals: {club.ft} team{club.ft > 1 ? "s" : ""}{club.fw > 0 ? `, ${club.fw} title${club.fw > 1 ? "s" : ""}` : ""}</>}
        {club.r != null && <><br />Best N1 team: #{club.r} nationally</>}
      </p>
      <p className="em-links">
        {lg && <a href={nplClubAnchor(club)}>{lg.n} club list ›</a>}
        {club.rid && <a href={SNM_TEAM(club.rid)}>Soccer Near Me ranking ›</a>}
      </p>
      {nearby.length > 0 && (
        <div className="em-near">
          <p>Nearby:</p>
          <ul>
            {nearby.slice(0, 8).map((c) => (
              <li key={c.i}><button type="button" onClick={() => onPick(c.i)}>{c.n}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
