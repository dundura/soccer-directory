"use client";

// Tournament search (Neil 2026-12-24): free-type autocomplete like the ECNL club search. Typing shows
// matching events (name, place · month); picking one opens its page (/youth-tournaments/<slug>).
// Matches name, city, state, country, month or type. "Find" with nothing typed goes to the full table.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { TournamentPick } from "@/data/tournaments";
import { TournamentLogo } from "./tournament-logo";
import "./academy-search.css";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function matches(rows: TournamentPick[], q: string): TournamentPick[] {
  const t = norm(q);
  if (!t) return rows;
  const score = (r: TournamentPick) => {
    const n = norm(r[1]);
    if (n.startsWith(t)) return 0;
    if (n.split(" ").some((w) => w.startsWith(t))) return 1;
    const place = norm(r[2]);
    if (place.split(" ").some((w) => w.startsWith(t)) || place.includes(t)) return 2;
    if (norm(r[3]).includes(t) || norm(r[4]).includes(t)) return 3;
    if (n.includes(t)) return 4;
    return 9;
  };
  return rows.map((r) => ({ r, s: score(r) })).filter((x) => x.s < 9).sort((x, y) => x.s - y.s || x.r[1].localeCompare(y.r[1])).map((x) => x.r);
}

/** Also used by the youth soccer camps pages (basePath /youth-soccer-camps, camp wording). */
export function TournamentSearch({ rows, tableId, pillarHref, basePath = "/youth-tournaments", noun = "tournament", label = "Event", placeholder = "Type a tournament, city or state" }: { rows: TournamentPick[]; tableId: string; pillarHref?: string; basePath?: string; noun?: string; label?: string; placeholder?: string }) {
  const id = useId();
  const listId = `${id}-list`;
  const formRef = useRef<HTMLFormElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [miss, setMiss] = useState(false);
  const shown = useMemo(() => matches(rows, text).slice(0, 60), [rows, text]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!formRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function pick(r: TournamentPick) {
    setText(r[1]);
    setOpen(false);
    window.location.href = `${basePath}/${r[0]}`;
  }

  function find() {
    if (!norm(text)) {
      setOpen(false);
      if (pillarHref) window.location.href = `${pillarHref}#${tableId}`;
      else document.getElementById(tableId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const best = shown[active >= 0 && active < shown.length ? active : 0];
    if (best) pick(best);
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
    <form ref={formRef} className="ac-search" role="search" aria-label={`Find a youth soccer ${noun}`} onSubmit={(e) => { e.preventDefault(); find(); }}>
      <div className="ac-field">
        <svg className="ac-shield" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M7 4h10v3a5 5 0 0 1-10 0V4Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7 5.5H4.5a2.5 2.5 0 0 0 2.6 3.4M17 5.5h2.5a2.5 2.5 0 0 1-2.6 3.4M12 12v4M8.5 20h7M9.5 16h5v4h-5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <label className="ac-label" htmlFor={`${id}-in`}>{label}</label>
        <input
          id={`${id}-in`}
          className="ac-input"
          type="search"
          enterKeyHint="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 && shown[active] ? `${id}-${shown[active][0]}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          value={text}
          placeholder={placeholder}
          onChange={(e) => { setText(e.target.value); setActive(e.target.value.trim() ? 0 : -1); setMiss(false); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => { if (!formRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
          onKeyDown={onKey}
        />
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label={`${noun.charAt(0).toUpperCase()}${noun.slice(1)}s`}>
            {shown.length === 0 && <li className="ac-none" aria-live="polite">{miss ? `No ${noun} found` : `No ${noun} matches “${text}”`}</li>}
            {shown.map((r, i) => (
              <li
                key={r[0]}
                id={`${id}-${r[0]}`}
                role="option"
                tabIndex={-1}
                aria-selected={i === active}
                className={i === active ? "ac-on" : ""}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(r)}
              >
                <TournamentLogo src={r[5]} name={r[1]} size={28} />
                <span className="ac-name">{r[1]}</span>
                <small className="ec-meta">{[r[2], r[3]].filter(Boolean).join(" · ")}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="submit" className="ac-go">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Find
      </button>
      {miss && !open && <p className="ac-miss" role="status">No {noun} found</p>}
    </form>
  );
}
