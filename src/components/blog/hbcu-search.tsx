"use client";

// HBCU soccer program search (Neil 2026-12-24): free-type autocomplete like the world academy search.
// Typing shows matching schools (name, city, division); picking one opens its program page at
// /hbcu-soccer/<school>. "Find" with nothing typed goes to the full programs table on the pillar.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { HBCU_PILLAR_SLUG, HBCU_SCHOOLS, HBCU_TABLE_ID, hbcuCrest, hbcuPath, hbcuSports, type HbcuSchool } from "@/data/hbcu-soccer";
import { ClubCrest } from "./club-crest";
import "./academy-search.css";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

/** Name starting with the text first, then a word in the name, then state/city/conference. */
function matches(q: string): HbcuSchool[] {
  const t = norm(q);
  const all = [...HBCU_SCHOOLS].sort((a, b) => a.n.localeCompare(b.n));
  if (!t) return all;
  const score = (s: HbcuSchool) => {
    const n = norm(`${s.n} ${s.short} ${s.alt ?? ""}`);
    if (n.startsWith(t)) return 0;
    if (n.split(" ").some((w) => w.startsWith(t))) return 1;
    if (norm(s.state) === t || norm(s.stateName).startsWith(t) || norm(s.city).startsWith(t)) return 2;
    if (norm(`${s.div} ${s.men?.conf ?? ""} ${s.women?.conf ?? ""}`).includes(t)) return 3;
    if (n.includes(t)) return 4;
    return 9;
  };
  return all.map((s) => ({ s, k: score(s) })).filter((x) => x.k < 9).sort((x, y) => x.k - y.k || x.s.n.localeCompare(y.s.n)).map((x) => x.s);
}

export function HbcuSearch({ compact = false, current }: { compact?: boolean; current?: string }) {
  const id = useId();
  const listId = `${id}-list`;
  const formRef = useRef<HTMLFormElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [miss, setMiss] = useState(false);
  const shown = useMemo(() => matches(text), [text]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!formRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function openSchool(s: HbcuSchool) {
    setText(s.n);
    setOpen(false);
    window.location.href = hbcuPath(s.slug);
  }

  function toTable() {
    const el = window.location.pathname.endsWith(`/blog/${HBCU_PILLAR_SLUG}`) ? document.getElementById(HBCU_TABLE_ID) : null;
    setOpen(false);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${HBCU_TABLE_ID}`);
    } else window.location.href = `/blog/${HBCU_PILLAR_SLUG}#${HBCU_TABLE_ID}`;
  }

  function find() {
    if (!norm(text)) { toTable(); return; }
    const best = shown[active >= 0 && active < shown.length ? active : 0];
    if (best) openSchool(best);
    else { setMiss(true); setOpen(true); }
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const n = shown.length;
      if (n) setActive((a) => (e.key === "ArrowDown" ? (a + 1) % n : (a <= 0 ? n - 1 : a - 1)));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <form
      ref={formRef}
      className={`ac-search${compact ? " ac-compact" : ""}`}
      role="search"
      aria-label="Find an HBCU soccer program"
      onSubmit={(e) => { e.preventDefault(); find(); }}
    >
      <div className="ac-field">
        <svg className="ac-shield" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M12 3 2.5 7.5 12 12l9.5-4.5L12 3Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M6 9.6V15c0 1.6 2.7 3 6 3s6-1.4 6-3V9.6M21.5 7.5V13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <label className="ac-label" htmlFor={`${id}-in`}>School</label>
        <input
          id={`${id}-in`}
          className="ac-input"
          type="search"
          enterKeyHint="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 && shown[active] ? `${id}-${shown[active].slug}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          value={text}
          placeholder="Type a school or state (e.g. Howard)"
          onChange={(e) => { setText(e.target.value); setActive(e.target.value.trim() ? 0 : -1); setMiss(false); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => { if (!formRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
          onKeyDown={onKey}
        />
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label="HBCU soccer programs">
            {shown.length === 0 && <li className="ac-none" aria-live="polite">{miss ? "No school found" : `No school matches “${text}”`}</li>}
            {shown.map((s, i) => (
              <li
                key={s.slug}
                id={`${id}-${s.slug}`}
                role="option"
                tabIndex={-1}
                aria-selected={i === active}
                className={`${i === active ? "ac-on" : ""}${s.slug === current ? " ac-here" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => openSchool(s)}
              >
                <ClubCrest className="wh-crest" src={hbcuCrest(s.slug)} name={s.n} size={24} />
                <span className="ac-rank ec-rank">{s.div.replace("NCAA ", "")}</span>
                <span className="ac-name">{s.n}</span>
                <small className="ec-meta">{s.state} · {hbcuSports(s)}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="submit" className="ac-go">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Find a program
      </button>
      {miss && !open && <p className="ac-miss" role="status">No school found</p>}
    </form>
  );
}
