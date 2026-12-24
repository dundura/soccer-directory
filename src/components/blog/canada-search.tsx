"use client";

// Canada college soccer search (Neil 2026-12-24): free-type autocomplete like the world academy search.
// Typing shows matching programs (school, team, city, conference); picking one opens its profile page.
// "Find" with nothing typed goes to the full program table on the pillar. Used in the pillar hero and
// on every program page.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CANADA_PILLAR, CANADA_PROGRAMS, CANADA_TABLE_ID, canadaCrest, canadaPath, conferenceOf, type CanadaProgram } from "@/data/canada-college";
import { ClubCrest } from "./club-crest";
import "./academy-search.css";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const ALL = [...CANADA_PROGRAMS].sort((a, b) => a.team.localeCompare(b.team));

/** Name or team starting with the text first, then a word in them, then city, province or conference. */
function matches(q: string): CanadaProgram[] {
  const t = norm(q);
  if (!t) return ALL;
  const score = (a: CanadaProgram) => {
    const n = norm(`${a.team} ${a.n} ${a.alt ?? ""}`);
    if (n.startsWith(t)) return 0;
    if (n.split(" ").some((w) => w.startsWith(t))) return 1;
    if (norm(a.city).startsWith(t) || norm(a.prov) === t || norm(conferenceOf(a).name).startsWith(t) || norm(a.assoc).startsWith(t)) return 2;
    if (n.includes(t)) return 3;
    return 9;
  };
  return ALL.map((a) => ({ a, s: score(a) })).filter((x) => x.s < 9).sort((x, y) => x.s - y.s || x.a.team.localeCompare(y.a.team)).map((x) => x.a);
}

export function CanadaSearch({ compact = false, current }: { compact?: boolean; current?: string }) {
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

  function openGuide(a: CanadaProgram) {
    setText(a.team);
    setOpen(false);
    window.location.href = canadaPath(a.slug);
  }

  function toRanking() {
    const el = window.location.pathname.endsWith(CANADA_PILLAR) ? document.getElementById(CANADA_TABLE_ID) : null;
    setOpen(false);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${CANADA_TABLE_ID}`);
    } else window.location.href = `${CANADA_PILLAR}#${CANADA_TABLE_ID}`;
  }

  function find() {
    if (!norm(text)) { toRanking(); return; }
    const best = shown[active >= 0 && active < shown.length ? active : 0];
    if (best) openGuide(best);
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
      aria-label="Find a Canadian college soccer program"
      onSubmit={(e) => { e.preventDefault(); find(); }}
    >
      <div className="ac-field">
        <svg className="ac-shield" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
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
          placeholder="Type a school or city (e.g. UBC, Halifax)"
          onChange={(e) => { setText(e.target.value); setActive(e.target.value.trim() ? 0 : -1); setMiss(false); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => { if (!formRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
          onKeyDown={onKey}
        />
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label="Canadian college soccer programs">
            {shown.length === 0 && <li className="ac-none" aria-live="polite">{miss ? "No school found" : `No school matches “${text}”`}</li>}
            {shown.map((a, i) => (
              <li
                key={a.slug}
                id={`${id}-${a.slug}`}
                role="option"
                tabIndex={-1}
                aria-selected={i === active}
                className={`${i === active ? "ac-on" : ""}${a.slug === current ? " ac-here" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => openGuide(a)}
              >
                <span className="ac-rank ec-rank">{a.assoc === "CCAA" ? "CCAA" : "U SP"}</span>
                <ClubCrest className="wh-crest" src={canadaCrest(a.slug)} name={a.team} size={24} />
                <span className="ac-name">{a.team}</span>
                <small className="ec-meta">{a.city}, {a.prov}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="submit" className="ac-go">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Find a school
      </button>
      {miss && !open && <p className="ac-miss" role="status">No school found</p>}
    </form>
  );
}
