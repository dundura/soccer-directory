"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { EcnlMapClub } from "@/data/ecnl-map";
import { ClubCrest } from "./club-crest";
import "./ecnl-map.css";

// Interactive club map on the ECNL clubs pillars (Neil 2026-12-24): one dot per club on a US map
// (Albers USA, 975x610, positions computed offline); tap a dot to see the club. One tab stop:
// arrow keys move between clubs by rank, Enter opens the card, Escape closes it.
const W = 975;
const H = 610;
const SNM = "https://www.soccer-near-me.com";
const CARD_W = 290;
const NEAR_PX = 18;

function snmLabel(l?: string) {
  if (!l) return "Soccer Near Me";
  if (/club page/i.test(l)) return "Club page on Soccer Near Me";
  return /RL/.test(l) ? "Soccer Near Me ranking (RL team)" : "Soccer Near Me ranking";
}

/** Labels default to the ECNL pillars; other pillars pass their own: label/topKey (Girls Academy) or
 *  text (independent MLS NEXT clubs). */
type MapText = { title?: string; label?: string; filter?: string; allLabel?: string; metaSuffix?: string; topN?: number; topLabel?: string; restLabel?: string };

export function EcnlMap({ clubs, gender, label: labelProp, topKey, text }: { clubs: EcnlMapClub[]; gender: "girls" | "boys"; label?: string; topKey?: string; text?: MapText }) {
  const [conf, setConf] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [active, setActive] = useState(clubs[0]?.r ?? 1);
  const [width, setWidth] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);
  const dots = useRef(new Map<number, HTMLButtonElement>());

  const confs = useMemo(() => Array.from(new Set(clubs.flatMap((c) => c.c.split(/;\s*/)))).sort(), [clubs]);
  const shown = useMemo(() => clubs.filter((c) => !conf || c.c.split(/;\s*/).includes(conf)).sort((a, b) => a.r - b.r), [clubs, conf]);
  const byRank = useMemo(() => new Map(clubs.map((c) => [c.r, c])), [clubs]);
  const club = open != null ? byRank.get(open) ?? null : null;

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Close when the filter hides the open club.
  useEffect(() => {
    if (open != null && !shown.some((c) => c.r === open)) setOpen(null);
    if (!shown.some((c) => c.r === active) && shown[0]) setActive(shown[0].r);
  }, [shown, open, active]);

  // Click outside the map closes the card.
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
  const nearby = club
    ? shown.filter((c) => c.r !== club.r && Math.hypot(c.x - club.x, c.y - club.y) * scale < NEAR_PX)
    : [];

  const focusRank = (r: number) => {
    setActive(r);
    dots.current.get(r)?.focus();
  };
  const choose = (r: number) => {
    setActive(r);
    setOpen((o) => (o === r ? null : r));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const i = shown.findIndex((c) => c.r === active);
    let j = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(shown.length - 1, i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(0, i - 1);
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = shown.length - 1;
    else if (e.key === "Escape" && open != null) {
      e.preventDefault();
      setOpen(null);
      return;
    }
    if (j >= 0 && shown[j]) {
      e.preventDefault();
      focusRank(shown[j].r);
      if (open != null) setOpen(shown[j].r);
    }
  };

  // Desktop: the card floats next to the dot and stays inside the map. Phones: it sits under the map.
  let cardStyle: React.CSSProperties | undefined;
  if (club && !below && width) {
    const px = club.x * scale;
    const py = club.y * scale;
    const left = Math.max(8, Math.min(width - CARD_W - 8, px - CARD_W / 2));
    const h = H * scale;
    cardStyle = py > h / 2 ? { left, bottom: h - py + 16 } : { left, top: py + 16 };
  }

  const label = text?.label ?? labelProp ?? (gender === "girls" ? "ECNL Girls" : "ECNL Boys");
  const topN = text?.topN ?? 25;
  const suffix = text?.metaSuffix ?? " conference";
  return (
    <section className="em" aria-labelledby="em-title">
      <div className="em-head">
        <h2 id="em-title" className="em-title">{text?.title ?? `Map of every ${label} club`}</h2>
        <label className="em-filter">
          <span>{text?.filter ?? "Conference"}</span>
          <select value={conf} onChange={(e) => setConf(e.target.value)}>
            <option value="">{text?.allLabel ?? "All conferences"} ({clubs.length})</option>
            {confs.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="em-map" ref={mapRef} onClick={(e) => { if (!(e.target as HTMLElement).closest("button, .em-card")) setOpen(null); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="em-us" src="/ecnl-map/us-states.svg" alt="" aria-hidden="true" width={W} height={H} decoding="async" />
        <div className="em-dots" role="group" aria-label={`${label} clubs on a US map. Use the arrow keys to move between clubs by rank, Enter to open one.`} onKeyDown={onKey}>
          {[...shown].reverse().map((c) => (
            <button
              key={c.r}
              type="button"
              ref={(el) => { if (el) dots.current.set(c.r, el); else dots.current.delete(c.r); }}
              className={`em-dot${c.r <= topN ? " em-top" : ""}${open === c.r ? " em-on" : ""}`}
              style={{ left: `${(c.x / W) * 100}%`, top: `${(c.y / H) * 100}%` }}
              tabIndex={c.r === active ? 0 : -1}
              aria-label={`#${c.r} ${c.n}, ${c.l}`}
              aria-expanded={open === c.r}
              aria-controls="em-card"
              onClick={() => choose(c.r)}
              onFocus={() => setActive(c.r)}
            />
          ))}
        </div>
        {club && !below && <Card club={club} suffix={suffix} nearby={nearby} style={cardStyle} onPick={(r) => { setOpen(r); focusRank(r); }} onClose={() => { setOpen(null); dots.current.get(club.r)?.focus(); }} />}
      </div>
      {club && below && <Card club={club} suffix={suffix} nearby={nearby} below onPick={(r) => { setOpen(r); focusRank(r); }} onClose={() => { setOpen(null); dots.current.get(club.r)?.focus(); }} />}
      <p className="em-key">
        <span><i className="em-k em-top" aria-hidden="true" />{text?.topLabel ?? topKey ?? "Top 25 (club guide)"}</span>
        <span><i className="em-k" aria-hidden="true" />{text?.restLabel ?? `Ranked ${topN + 1}–${clubs.length}`}</span>
        <span className="em-tip">{below ? "Tap" : "Click"} a dot to see the club.</span>
      </p>
    </section>
  );
}

function Card({ club, suffix, nearby, style, below, onPick, onClose }: {
  club: EcnlMapClub;
  suffix: string;
  nearby: EcnlMapClub[];
  style?: React.CSSProperties;
  below?: boolean;
  onPick: (r: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!below || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 0) ref.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [below, club.r]);
  return (
    <div id="em-card" ref={ref} className={`em-card${below ? " em-below" : ""}`} style={style} role="region" aria-live="polite" aria-label={`${club.n} details`}>
      <button type="button" className="em-x" aria-label="Close" onClick={onClose}>×</button>
      {club.k !== undefined ? <ClubCrest key={club.r} className="em-crest" src={club.k} name={club.n} size={56} /> : club.ki ? <span className="em-crest em-crest-i" aria-hidden="true">{club.ki}</span> : null}
      <p className="em-rank">#{club.r}</p>
      <p className="em-name">{club.n}</p>
      <p className="em-meta">{club.l}<br />{club.c.replace(/;\s*/g, " / ")}{suffix}</p>
      <p className="em-links">
        {club.p && <a href={club.p}>Club profile ›</a>}
        {club.g && <a href={club.g}>Club guide ›</a>}
        {club.s && <a href={`${SNM}${club.s}`}>{snmLabel(club.sl)} ›</a>}
      </p>
      {nearby.length > 0 && (
        <div className="em-near">
          <p>Nearby:</p>
          <ul>
            {nearby.slice(0, 8).map((c) => (
              <li key={c.r}><button type="button" onClick={() => onPick(c.r)}>#{c.r} {c.n}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
