"use client";

// MLS academy search (Neil 2026-12-23): pick or type a club, then "Find a guide" opens that club's
// MyGuestPlayers guide. "All clubs" goes to the full ranking table on the pillar post.
// Used in the pillar hero and, compact, near the top of each of the 30 club guides.
import { useId, useMemo, useRef, useState } from "react";
import { MLS_ACADEMIES, MLS_PILLAR_SLUG, MLS_RANKING_ID, type MlsAcademy } from "@/data/mls-academies";
import "./academy-search.css";

type Option = { key: string; label: string; club: MlsAcademy | null };
const ALL: Option = { key: "all", label: "All clubs", club: null };
const OPTIONS: Option[] = [ALL, ...MLS_ACADEMIES.map((a) => ({ key: a.slug, label: a.name, club: a }))];

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function Shield() {
  return (
    <svg className="ac-shield" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d="M12 2.5 4.5 5.4v5.8c0 4.6 3.1 8.6 7.5 10.3 4.4-1.7 7.5-5.7 7.5-10.3V5.4L12 2.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m8.6 12 2.4 2.4 4.4-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AcademySearch({ compact = false, current }: { compact?: boolean; current?: string }) {
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Option>(ALL);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const shown = useMemo(() => {
    const q = norm(text);
    if (!q) return OPTIONS;
    return OPTIONS.filter((o) => o.club && (norm(o.label).includes(q) || norm(o.club.club).includes(q)));
  }, [text]);

  function choose(o: Option) {
    setPicked(o);
    setText("");
    setOpen(false);
  }

  function go(o: Option = picked) {
    if (!o.club) {
      const onPillar = window.location.pathname.endsWith(`/blog/${MLS_PILLAR_SLUG}`);
      const el = onPillar ? document.getElementById(MLS_RANKING_ID) : null;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        history.replaceState(null, "", `#${MLS_RANKING_ID}`);
      } else window.location.href = `/blog/${MLS_PILLAR_SLUG}#${MLS_RANKING_ID}`;
      return;
    }
    window.location.href = `/blog/${o.club.slug}`;
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) { setOpen(true); return; }
      const n = shown.length;
      if (n) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + n) % n);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = open ? shown[active] : undefined;
      if (o) { choose(o); go(o); } else go();
    } else if (e.key === "Escape") {
      setOpen(false);
      setText("");
    }
  }

  return (
    <form
      className={`ac-search${compact ? " ac-compact" : ""}`}
      role="search"
      aria-label="Find an MLS academy guide"
      onSubmit={(e) => {
        e.preventDefault();
        // Typed but not picked yet ("char"): the first match wins.
        const typed = norm(text) ? shown.find((o) => o.club) : undefined;
        if (typed) choose(typed);
        go(typed ?? picked);
      }}
    >
      <div className="ac-field">
        <Shield />
        <label className="ac-label" htmlFor={`${id}-in`}>Academy</label>
        <input
          ref={inputRef}
          id={`${id}-in`}
          className="ac-input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && shown[active] ? `${id}-${shown[active].key}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={open ? text : picked.label}
          placeholder={picked.label}
          onChange={(e) => { setText(e.target.value); setActive(0); setOpen(true); }}
          onFocus={() => { setText(""); setActive(Math.max(0, OPTIONS.indexOf(picked))); setOpen(true); }}
          onClick={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKey}
        />
        <button
          type="button"
          className="ac-caret"
          tabIndex={-1}
          aria-label="Show all clubs"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { if (open) setOpen(false); else inputRef.current?.focus(); }}
        >
          <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label="MLS academies">
            {shown.length === 0 && <li className="ac-none">No club matches “{text}”</li>}
            {shown.map((o, i) => (
              <li
                key={o.key}
                id={`${id}-${o.key}`}
                role="option"
                aria-selected={i === active}
                className={`${i === active ? "ac-on" : ""}${o.club?.slug === current ? " ac-here" : ""}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o)}
              >
                {o.club ? (
                  <>
                    <span className="ac-rank">{o.club.rank}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={o.club.crest} alt="" width={22} height={22} loading="lazy" decoding="async" />
                    {o.label}
                  </>
                ) : (
                  <b>All clubs <small>· full ranking</small></b>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="submit" className="ac-go">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Find a guide
      </button>
    </form>
  );
}

/** Row of club crests; each links to that club's guide, and the arrows scroll the row. */
export function CrestStrip() {
  const row = useRef<HTMLUListElement>(null);
  const scroll = (dir: number) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * Math.max(200, el.clientWidth * 0.8), behavior: "smooth" });
  };
  return (
    <nav className="ac-crests" aria-label="MLS academy guides by club">
      <div className="ac-crests-in">
        <button type="button" className="ac-arrow" aria-label="Previous clubs" onClick={() => scroll(-1)}>‹</button>
        <ul ref={row}>
          {MLS_ACADEMIES.map((a) => (
            <li key={a.slug}>
              <a href={`/blog/${a.slug}`} title={`${a.name} Academy guide`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.crest} alt={`${a.name} Academy guide`} width={84} height={84} loading="lazy" decoding="async" />
              </a>
            </li>
          ))}
        </ul>
        <button type="button" className="ac-arrow" aria-label="More clubs" onClick={() => scroll(1)}>›</button>
      </div>
    </nav>
  );
}
