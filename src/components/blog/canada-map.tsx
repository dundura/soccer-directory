"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CANADA_MAP, CANADA_PROGRAMS, canadaCrest, canadaPath, confLabel, genders, type CanadaProgram } from "@/data/canada-college";
import { ClubCrest } from "./club-crest";
import "./ecnl-map.css";
import "./world-map.css";

// Canada college soccer map on the pillar (Neil 2026-12-24). Same approach as the ECNL / world maps:
// a static Lambert outline of Canada with positions precomputed offline, one dot per school.
// Filters: association (U SPORTS / CCAA) and men's / women's. One tab stop: arrow keys move between
// schools west to east, Enter opens the card, Escape closes it.
const CARD_W = 290;
const NEAR_PX = 14;
const ORDER = [...CANADA_PROGRAMS].sort((a, b) => a.x - b.x || a.y - b.y);

export function CanadaMap() {
  const [assoc, setAssoc] = useState<"" | "U SPORTS" | "CCAA">("");
  const [side, setSide] = useState<"" | "m" | "w">("");
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState(ORDER[0].slug);
  const [width, setWidth] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);
  const dots = useRef(new Map<string, HTMLButtonElement>());
  const { w: W, h: H, src } = CANADA_MAP;

  const shown = useMemo(() => ORDER.filter((p) => (!assoc || p.assoc === assoc) && (!side || p[side])), [assoc, side]);
  const club = open ? shown.find((a) => a.slug === open) ?? null : null;

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (open && !shown.some((a) => a.slug === open)) setOpen(null);
    if (!shown.some((a) => a.slug === active) && shown[0]) setActive(shown[0].slug);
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
  const nearby = club ? shown.filter((a) => a.slug !== club.slug && Math.hypot(a.x - club.x, a.y - club.y) * scale < NEAR_PX) : [];

  const focusSlug = (s: string) => { setActive(s); dots.current.get(s)?.focus(); };
  const choose = (s: string) => { setActive(s); setOpen((o) => (o === s ? null : s)); };
  const onKey = (e: React.KeyboardEvent) => {
    const i = shown.findIndex((a) => a.slug === active);
    let j = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(shown.length - 1, i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(0, i - 1);
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = shown.length - 1;
    else if (e.key === "Escape" && open) { e.preventDefault(); setOpen(null); return; }
    if (j >= 0 && shown[j]) {
      e.preventDefault();
      focusSlug(shown[j].slug);
      if (open) setOpen(shown[j].slug);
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
  const pick = (s: string) => { setOpen(s); focusSlug(s); };
  const close = () => { if (club) dots.current.get(club.slug)?.focus(); setOpen(null); };
  const nUs = CANADA_PROGRAMS.filter((p) => p.assoc === "U SPORTS").length;

  return (
    <section className="em wm" aria-labelledby="cm-title">
      <div className="em-head">
        <h2 id="cm-title" className="em-title">Map of every Canadian college soccer program</h2>
        <div className="wm-tools">
          <label className="em-filter">
            <span>League</span>
            <select value={assoc} onChange={(e) => setAssoc(e.target.value as typeof assoc)}>
              <option value="">All ({CANADA_PROGRAMS.length})</option>
              <option value="U SPORTS">U SPORTS universities ({nUs})</option>
              <option value="CCAA">CCAA colleges ({CANADA_PROGRAMS.length - nUs})</option>
            </select>
          </label>
          <label className="em-filter">
            <span>Team</span>
            <select value={side} onChange={(e) => setSide(e.target.value as typeof side)}>
              <option value="">Men&rsquo;s and women&rsquo;s</option>
              <option value="m">Men&rsquo;s</option>
              <option value="w">Women&rsquo;s</option>
            </select>
          </label>
        </div>
      </div>
      <div className="em-map wm-map" ref={mapRef} style={{ aspectRatio: `${W}/${H}` }} onClick={(e) => { if (!(e.target as HTMLElement).closest("button, .em-card")) setOpen(null); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="em-us" src={src} alt="" aria-hidden="true" width={W} height={H} decoding="async" />
        <div className="em-dots" role="group" aria-label="Canadian college soccer programs on a map. Use the arrow keys to move between schools from west to east, Enter to open one." onKeyDown={onKey}>
          {shown.map((a) => (
            <button
              key={a.slug}
              type="button"
              ref={(el) => { if (el) dots.current.set(a.slug, el); else dots.current.delete(a.slug); }}
              className={`em-dot${a.assoc === "U SPORTS" ? " em-top" : ""}${open === a.slug ? " em-on" : ""}`}
              style={{ left: `${(a.x / W) * 100}%`, top: `${(a.y / H) * 100}%` }}
              tabIndex={a.slug === active ? 0 : -1}
              aria-label={`${a.team}, ${a.city}, ${a.prov}, ${a.assoc}`}
              aria-expanded={open === a.slug}
              aria-controls="cm-card"
              onClick={() => choose(a.slug)}
              onFocus={() => setActive(a.slug)}
            />
          ))}
        </div>
        {club && !below && <Card a={club} nearby={nearby} style={cardStyle} onPick={pick} onClose={close} />}
      </div>
      {club && below && <Card a={club} nearby={nearby} below onPick={pick} onClose={close} />}
      <p className="em-key">
        <span><i className="em-k em-top" aria-hidden="true" />U SPORTS university</span>
        <span><i className="em-k" aria-hidden="true" />CCAA college</span>
        <span className="em-tip">{below ? "Tap" : "Click"} a dot to see the school.</span>
      </p>
    </section>
  );
}

function Card({ a, nearby, style, below, onPick, onClose }: {
  a: CanadaProgram;
  nearby: CanadaProgram[];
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
  }, [below, a.slug]);
  const titles = a.natM.length + a.natW.length;
  return (
    <div id="cm-card" ref={ref} className={`em-card${below ? " em-below" : ""}`} style={style} role="region" aria-live="polite" aria-label={`${a.team} details`}>
      <button type="button" className="em-x" aria-label="Close" onClick={onClose}>×</button>
      <ClubCrest key={a.slug} className="em-crest" src={canadaCrest(a.slug)} name={a.team} size={56} />
      <p className="em-rank">{confLabel(a)}</p>
      <p className="em-name">{a.team}</p>
      <p className="em-meta">
        {a.city}, {a.prov}
        <br />{genders(a)} soccer
        {titles > 0 && <><br />National titles since 2015: {[...a.natM.map((y) => `M ${y}`), ...a.natW.map((y) => `W ${y}`)].join(", ")}</>}
      </p>
      <p className="em-links">
        <a href={canadaPath(a.slug)}>Program profile ›</a>
      </p>
      {nearby.length > 0 && (
        <div className="em-near">
          <p>Nearby:</p>
          <ul>
            {nearby.slice(0, 8).map((c) => (
              <li key={c.slug}><button type="button" onClick={() => onPick(c.slug)}>{c.team}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
