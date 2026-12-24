"use client";

// World academy search (Neil 2026-12-24): free-type autocomplete like the MLS academy search. Typing
// shows matching academies (rank, name, country); picking one opens its MyGuestPlayers guide. "Find"
// with nothing typed goes to the full ranking table. Used in the world hero and, compact, on each guide.
// The 30 MLS academies are listed too ("US") and open their MLS guides.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { WORLD_ACADEMIES, WORLD_RANKING_ID, WORLD_RANKING_SLUG, worldCrest, type WorldAcademy } from "@/data/world-academies";
import "./academy-search.css";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Name starting with the text first, then a word in the name, then city or country. */
function matches(q: string): WorldAcademy[] {
  const t = norm(q);
  if (!t) return WORLD_ACADEMIES;
  const score = (a: WorldAcademy) => {
    const n = norm(`${a.n} ${a.alt ?? ""}`);
    if (n.startsWith(t)) return 0;
    if (n.split(" ").some((w) => w.startsWith(t))) return 1;
    if (norm(a.country).startsWith(t) || norm(a.city).startsWith(t)) return 2;
    if (n.includes(t)) return 3;
    return 9;
  };
  return WORLD_ACADEMIES.map((a) => ({ a, s: score(a) })).filter((x) => x.s < 9).sort((x, y) => x.s - y.s || x.a.r - y.a.r).map((x) => x.a);
}

export function WorldSearch({ compact = false, current }: { compact?: boolean; current?: string }) {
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

  function openGuide(a: WorldAcademy) {
    setText(a.n);
    setOpen(false);
    window.location.href = `/blog/${a.slug}`;
  }

  function toRanking() {
    const el = window.location.pathname.endsWith(`/blog/${WORLD_RANKING_SLUG}`) ? document.getElementById(WORLD_RANKING_ID) : null;
    setOpen(false);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${WORLD_RANKING_ID}`);
    } else window.location.href = `/blog/${WORLD_RANKING_SLUG}#${WORLD_RANKING_ID}`;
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
      aria-label="Find a football academy guide"
      onSubmit={(e) => { e.preventDefault(); find(); }}
    >
      <div className="ac-field">
        <svg className="ac-shield" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3.5 12h17M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
        <label className="ac-label" htmlFor={`${id}-in`}>Academy</label>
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
          placeholder="Type a club or country (e.g. Benfica)"
          onChange={(e) => { setText(e.target.value); setActive(e.target.value.trim() ? 0 : -1); setMiss(false); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => { if (!formRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
          onKeyDown={onKey}
        />
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label="Football academies">
            {shown.length === 0 && <li className="ac-none" aria-live="polite">{miss ? "No academy found" : `No academy matches “${text}”`}</li>}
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
                <span className="ac-rank ec-rank">{a.us ? "US" : a.spot ? "★" : `#${a.r}`}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="wh-crest" src={worldCrest(a)} alt="" width={24} height={24} loading="lazy" decoding="async" />
                <span className="ac-name">{a.n}</span>
                <small className="ec-meta">{a.us ? `${a.country} · MLS #${a.us}` : a.country}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="submit" className="ac-go">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Find a guide
      </button>
      {miss && !open && <p className="ac-miss" role="status">No academy found</p>}
    </form>
  );
}
