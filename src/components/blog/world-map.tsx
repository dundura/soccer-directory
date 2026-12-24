"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WORLD_ACADEMIES, WORLD_MAP, type WorldAcademy } from "@/data/world-academies";
import "./ecnl-map.css";
import "./world-map.css";

// World academies map on the two world pillars (Neil 2026-12-24). Same approach as the ECNL map:
// a static SVG outline with positions precomputed offline (Natural Earth projection), one dot per
// academy. A World / Europe switch zooms into Europe, where most of the academies sit.
// One tab stop: arrow keys move between academies by rank, Enter opens the card, Escape closes it.
// The 30 MLS academies show as their own dot colour and open their MLS guides.
type View = "world" | "europe";
const CARD_W = 290;
const NEAR_PX = 18;

const label = (a: WorldAcademy) => (a.us ? `MLS #${a.us}` : a.spot ? "★" : `#${a.r}`);
const pos = (a: WorldAcademy, v: View) => (v === "world" ? { x: a.wx, y: a.wy } : a.ex != null && a.ey != null ? { x: a.ex, y: a.ey } : null);

export function WorldMap() {
  const [view, setView] = useState<View>("world");
  const [region, setRegion] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState(WORLD_ACADEMIES[0].slug);
  const [width, setWidth] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);
  const dots = useRef(new Map<string, HTMLButtonElement>());
  const { w: W, h: H, src } = WORLD_MAP[view];

  const regions = useMemo(() => Array.from(new Set(WORLD_ACADEMIES.map((a) => a.region))).sort(), []);
  const shown = useMemo(
    () => WORLD_ACADEMIES.filter((a) => (!region || a.region === region) && pos(a, view)).sort((a, b) => a.r - b.r),
    [region, view],
  );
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
  const cp = club ? pos(club, view) : null;
  const nearby = club && cp
    ? shown.filter((a) => {
        const p = pos(a, view);
        return a.slug !== club.slug && p && Math.hypot(p.x - cp.x, p.y - cp.y) * scale < NEAR_PX;
      })
    : [];

  const focusSlug = (s: string) => {
    setActive(s);
    dots.current.get(s)?.focus();
  };
  const choose = (s: string) => {
    setActive(s);
    setOpen((o) => (o === s ? null : s));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const i = shown.findIndex((a) => a.slug === active);
    let j = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(shown.length - 1, i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(0, i - 1);
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = shown.length - 1;
    else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(null);
      return;
    }
    if (j >= 0 && shown[j]) {
      e.preventDefault();
      focusSlug(shown[j].slug);
      if (open) setOpen(shown[j].slug);
    }
  };

  let cardStyle: React.CSSProperties | undefined;
  if (club && cp && !below && width) {
    const px = cp.x * scale;
    const py = cp.y * scale;
    const left = Math.max(8, Math.min(width - CARD_W - 8, px - CARD_W / 2));
    const h = H * scale;
    cardStyle = py > h / 2 ? { left, bottom: h - py + 16 } : { left, top: py + 16 };
  }

  const ranked = WORLD_ACADEMIES.filter((a) => !a.spot && !a.us).length;
  const pick = (s: string) => { setOpen(s); focusSlug(s); };
  const close = () => { if (club) dots.current.get(club.slug)?.focus(); setOpen(null); };

  return (
    <section className="em wm" aria-labelledby="wm-title">
      <div className="em-head">
        <h2 id="wm-title" className="em-title">Map of the world&rsquo;s top academies</h2>
        <div className="wm-tools">
          <div className="wm-switch" role="group" aria-label="Map view">
            <button type="button" aria-pressed={view === "world"} onClick={() => setView("world")}>World</button>
            <button type="button" aria-pressed={view === "europe"} onClick={() => setView("europe")}>Europe</button>
          </div>
          <label className="em-filter">
            <span>Region</span>
            <select value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="">All ({WORLD_ACADEMIES.length})</option>
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="em-map wm-map" ref={mapRef} style={{ aspectRatio: `${W}/${H}` }} onClick={(e) => { if (!(e.target as HTMLElement).closest("button, .em-card")) setOpen(null); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="em-us" src={src} alt="" aria-hidden="true" width={W} height={H} decoding="async" />
        <div className="em-dots" role="group" aria-label={`Top football academies on a ${view} map. Use the arrow keys to move between academies by rank, Enter to open one.`} onKeyDown={onKey}>
          {[...shown].reverse().map((a) => {
            const p = pos(a, view)!;
            return (
              <button
                key={a.slug}
                type="button"
                ref={(el) => { if (el) dots.current.set(a.slug, el); else dots.current.delete(a.slug); }}
                className={`em-dot${!a.spot && !a.us && a.r <= 10 ? " em-top" : ""}${a.spot ? " wm-spot" : ""}${a.us ? " wm-us" : ""}${open === a.slug ? " em-on" : ""}`}
                style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
                tabIndex={a.slug === active ? 0 : -1}
                aria-label={`${a.spot ? "Spotlight" : label(a)} ${a.n}, ${a.city}, ${a.country}`}
                aria-expanded={open === a.slug}
                aria-controls="wm-card"
                onClick={() => choose(a.slug)}
                onFocus={() => setActive(a.slug)}
              />
            );
          })}
        </div>
        {club && !below && <Card a={club} nearby={nearby} style={cardStyle} onPick={pick} onClose={close} />}
      </div>
      {club && below && <Card a={club} nearby={nearby} below onPick={pick} onClose={close} />}
      <p className="em-key">
        <span><i className="em-k em-top" aria-hidden="true" />Top 10</span>
        <span><i className="em-k" aria-hidden="true" />Ranked 11–{ranked}</span>
        <span><i className="em-k wm-spot" aria-hidden="true" />Spotlight (Africa, Asia, Mexico)</span>
        <span><i className="em-k wm-us" aria-hidden="true" />MLS academies (US &amp; Canada)</span>
        <span className="em-tip">{below ? "Tap" : "Click"} a dot to see the academy.</span>
      </p>
    </section>
  );
}

function Card({ a, nearby, style, below, onPick, onClose }: {
  a: WorldAcademy;
  nearby: WorldAcademy[];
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
  return (
    <div id="wm-card" ref={ref} className={`em-card${below ? " em-below" : ""}`} style={style} role="region" aria-live="polite" aria-label={`${a.n} details`}>
      <button type="button" className="em-x" aria-label="Close" onClick={onClose}>×</button>
      <p className="em-rank">{a.us ? `MLS academy · #${a.us} in our MLS ranking` : a.spot ? "Spotlight academy" : `#${a.r} in the world`}</p>
      <p className="em-name">{a.n}</p>
      <p className="em-meta">
        {a.city}, {a.country}
        {a.idx != null && <><br />CIES training index {a.idx} (#{a.cies} worldwide)</>}
        {a.us != null && <><br />Outside the world top 150 on the same numbers</>}
      </p>
      <p className="em-links">
        <a href={`/blog/${a.slug}`}>Academy guide ›</a>
      </p>
      {nearby.length > 0 && (
        <div className="em-near">
          <p>Nearby:</p>
          <ul>
            {nearby.slice(0, 8).map((c) => (
              <li key={c.slug}><button type="button" onClick={() => onPick(c.slug)}>{label(c)} {c.n}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
