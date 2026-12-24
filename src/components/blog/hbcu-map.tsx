"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HBCU_DIVISIONS, hbcuCrest, hbcuPath, hbcuSports, type HbcuSchool } from "@/data/hbcu-soccer";
import { ClubCrest } from "./club-crest";
import "./ecnl-map.css";

// HBCU soccer map on the pillar (Neil 2026-12-24): the ECNL map approach (US map, Albers USA 975x610,
// positions computed offline from Census Gazetteer coordinates). One dot per school: red = men's and
// women's, navy = women's only, light blue = men's only. Tap a dot for the school card. Schools
// outside the map (US Virgin Islands) stay in the table. One tab stop; arrow keys move A-Z.
const W = 975;
const H = 610;
const CARD_W = 290;
const NEAR_PX = 18;

const kind = (s: HbcuSchool) => (s.men && s.women ? "both" : s.men ? "men" : "women");

export function HbcuMap({ schools }: { schools: HbcuSchool[] }) {
  const placed = useMemo(() => schools.filter((s) => s.x != null && s.y != null).sort((a, b) => a.n.localeCompare(b.n)), [schools]);
  const [div, setDiv] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState(placed[0]?.slug ?? "");
  const [width, setWidth] = useState(0);
  const mapRef = useRef<HTMLDivElement>(null);
  const dots = useRef(new Map<string, HTMLButtonElement>());

  const shown = useMemo(() => placed.filter((s) => !div || s.div === div), [placed, div]);
  const school = open ? placed.find((s) => s.slug === open) ?? null : null;

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (open && !shown.some((s) => s.slug === open)) setOpen(null);
    if (!shown.some((s) => s.slug === active) && shown[0]) setActive(shown[0].slug);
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
  const nearby = school ? shown.filter((s) => s.slug !== school.slug && Math.hypot(s.x! - school.x!, s.y! - school.y!) * scale < NEAR_PX) : [];

  const focusSlug = (slug: string) => { setActive(slug); dots.current.get(slug)?.focus(); };
  const choose = (slug: string) => { setActive(slug); setOpen((o) => (o === slug ? null : slug)); };
  const onKey = (e: React.KeyboardEvent) => {
    const i = shown.findIndex((s) => s.slug === active);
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
  if (school && !below && width) {
    const px = school.x! * scale;
    const py = school.y! * scale;
    const left = Math.max(8, Math.min(width - CARD_W - 8, px - CARD_W / 2));
    const h = H * scale;
    cardStyle = py > h / 2 ? { left, bottom: h - py + 16 } : { left, top: py + 16 };
  }
  const divs = HBCU_DIVISIONS.filter((d) => placed.some((s) => s.div === d.div));

  return (
    <section className="em hm" aria-labelledby="em-title">
      <div className="em-head">
        <h2 id="em-title" className="em-title">Map of every HBCU soccer program</h2>
        <label className="em-filter">
          <span>Division</span>
          <select value={div} onChange={(e) => setDiv(e.target.value)}>
            <option value="">All divisions ({placed.length})</option>
            {divs.map((d) => (
              <option key={d.div} value={d.div}>{d.label} ({placed.filter((s) => s.div === d.div).length})</option>
            ))}
          </select>
        </label>
      </div>
      <div className="em-map" ref={mapRef} onClick={(e) => { if (!(e.target as HTMLElement).closest("button, .em-card")) setOpen(null); }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="em-us" src="/ecnl-map/us-states.svg" alt="" aria-hidden="true" width={W} height={H} decoding="async" />
        <div className="em-dots" role="group" aria-label="HBCU soccer programs on a US map. Use the arrow keys to move between schools A to Z, Enter to open one." onKeyDown={onKey}>
          {shown.map((s) => (
            <button
              key={s.slug}
              type="button"
              ref={(el) => { if (el) dots.current.set(s.slug, el); else dots.current.delete(s.slug); }}
              className={`em-dot hm-${kind(s)}${open === s.slug ? " em-on" : ""}`}
              style={{ left: `${(s.x! / W) * 100}%`, top: `${(s.y! / H) * 100}%` }}
              tabIndex={s.slug === active ? 0 : -1}
              aria-label={`${s.n}, ${s.city}, ${s.state}: ${hbcuSports(s)}, ${s.div}`}
              aria-expanded={open === s.slug}
              aria-controls="em-card"
              onClick={() => choose(s.slug)}
              onFocus={() => setActive(s.slug)}
            />
          ))}
        </div>
        {school && !below && <Card s={school} nearby={nearby} style={cardStyle} onPick={(slug) => { setOpen(slug); focusSlug(slug); }} onClose={() => { setOpen(null); dots.current.get(school.slug)?.focus(); }} />}
      </div>
      {school && below && <Card s={school} nearby={nearby} below onPick={(slug) => { setOpen(slug); focusSlug(slug); }} onClose={() => { setOpen(null); dots.current.get(school.slug)?.focus(); }} />}
      <p className="em-key">
        <span><i className="em-k hm-both" aria-hidden="true" />Men&apos;s and women&apos;s</span>
        <span><i className="em-k hm-women" aria-hidden="true" />Women&apos;s only</span>
        <span><i className="em-k hm-men" aria-hidden="true" />Men&apos;s only</span>
        <span className="em-tip">{below ? "Tap" : "Click"} a dot to see the school.</span>
      </p>
    </section>
  );
}

function Card({ s, nearby, style, below, onPick, onClose }: {
  s: HbcuSchool;
  nearby: HbcuSchool[];
  style?: React.CSSProperties;
  below?: boolean;
  onPick: (slug: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!below || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 0) ref.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [below, s.slug]);
  const confs = Array.from(new Set([s.women?.conf, s.men?.conf].filter(Boolean)));
  return (
    <div id="em-card" ref={ref} className={`em-card${below ? " em-below" : ""}`} style={style} role="region" aria-live="polite" aria-label={`${s.n} details`}>
      <button type="button" className="em-x" aria-label="Close" onClick={onClose}>×</button>
      <ClubCrest key={s.slug} className="em-crest" src={hbcuCrest(s.slug)} name={s.n} size={56} />
      <p className="em-rank">{s.div}</p>
      <p className="em-name">{s.n}</p>
      <p className="em-meta">{s.city}, {s.state}<br />{hbcuSports(s)} · {confs.join(" / ")}</p>
      <p className="em-links"><a href={hbcuPath(s.slug)}>Program page ›</a></p>
      {nearby.length > 0 && (
        <div className="em-near">
          <p>Nearby:</p>
          <ul>
            {nearby.slice(0, 8).map((m) => (
              <li key={m.slug}><button type="button" onClick={() => onPick(m.slug)}>{m.n}</button></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
