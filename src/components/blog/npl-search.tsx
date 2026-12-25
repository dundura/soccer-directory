"use client";

// NPL league + club search (Neil 2026-12-24): free-type autocomplete like the world academy search.
// Typing shows matching leagues first, then clubs (name, place, league); picking a league opens its
// /npl/<league> page, picking a club opens its league page at the club's row. "Find" with nothing
// typed goes to the club list on the pillar. Used in the NPL hero and on every league page.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { WallRow, useSignupWall } from "@/components/mgp/guest-guide";
import { NPL_CLUBS, NPL_CLUBS_ID, NPL_LEAGUES, NPL_PILLAR_SLUG, nplClubAnchor, nplLeaguePath } from "@/data/npl";
import { NplCrest } from "./npl-crest";
import "./academy-search.css";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
type Hit = { key: string; label: string; meta: string; tag: string; href: string; crest: string };

const LEAGUE_HITS: (Hit & { words: string })[] = NPL_LEAGUES.map((l) => ({
  key: `l-${l.slug}`, label: l.n, meta: l.region, tag: "League", href: nplLeaguePath(l.slug), crest: l.slug, words: norm(`${l.n} ${l.short} ${l.states}`),
}));
const SHORT = new Map(NPL_LEAGUES.map((l) => [l.slug, l.short]));
const CLUB_HITS: (Hit & { words: string; place: string })[] = NPL_CLUBS.map((c) => ({
  key: `c-${c.lg}-${c.s}`, label: c.n, meta: [c.l, SHORT.get(c.lg)].filter(Boolean).join(" · "), tag: "Club", href: nplClubAnchor(c), crest: c.s, words: norm(c.n), place: norm(`${c.l} ${c.st}`),
}));

function matches(q: string): Hit[] {
  const t = norm(q);
  if (!t) return LEAGUE_HITS;
  const score = (words: string, place = "") => {
    if (words.startsWith(t)) return 0;
    if (words.split(" ").some((w) => w.startsWith(t))) return 1;
    if (place && place.split(" ").some((w) => w.startsWith(t))) return 2;
    if (words.includes(t)) return 3;
    return 9;
  };
  const leagues = LEAGUE_HITS.map((h) => ({ h, s: score(h.words) })).filter((x) => x.s < 9);
  const clubs = CLUB_HITS.map((h) => ({ h, s: score(h.words, h.place) + 0.5 })).filter((x) => x.s < 9);
  return [...leagues, ...clubs].sort((a, b) => a.s - b.s || a.h.label.localeCompare(b.h.label)).slice(0, 40).map((x) => x.h);
}

export function NplSearch({ compact = false, current }: { compact?: boolean; current?: string }) {
  const id = useId();
  const listId = `${id}-list`;
  const formRef = useRef<HTMLFormElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [miss, setMiss] = useState(false);
  const all = useMemo(() => matches(text), [text]);
  // Sign-up wall (Neil 2026-12-25): the first 3 matches, then "Sign up free to see all N results."
  const wall = useSignupWall();
  const shown = wall.unlocked ? all : all.slice(0, 3);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!formRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function go(h: Hit) {
    setText(h.label);
    setOpen(false);
    window.location.href = h.href;
  }

  function toList() {
    const el = window.location.pathname.endsWith(`/blog/${NPL_PILLAR_SLUG}`) ? document.getElementById(NPL_CLUBS_ID) : null;
    setOpen(false);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${NPL_CLUBS_ID}`);
    } else window.location.href = `/blog/${NPL_PILLAR_SLUG}#${NPL_CLUBS_ID}`;
  }

  function find() {
    if (!norm(text)) { toList(); return; }
    const best = shown[active >= 0 && active < shown.length ? active : 0];
    if (best) go(best);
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
      aria-label="Find an NPL league or club"
      onSubmit={(e) => { e.preventDefault(); find(); }}
    >
      <div className="ac-field">
        <svg className="ac-shield" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6l-8-3Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        <label className="ac-label" htmlFor={`${id}-in`}>League or club</label>
        <input
          id={`${id}-in`}
          className="ac-input"
          type="search"
          enterKeyHint="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 && shown[active] ? `${id}-${shown[active].key}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          value={text}
          placeholder="Type a league, club or city"
          onChange={(e) => { setText(e.target.value); setActive(e.target.value.trim() ? 0 : -1); setMiss(false); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => { if (!formRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
          onKeyDown={onKey}
        />
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label="NPL leagues and clubs">
            {shown.length === 0 && <li className="ac-none" aria-live="polite">{miss ? "No league or club found" : `No league or club matches “${text}”`}</li>}
            {shown.map((h, i) => (
              <li
                key={h.key}
                id={`${id}-${h.key}`}
                role="option"
                tabIndex={-1}
                aria-selected={i === active}
                className={`${i === active ? "ac-on" : ""}${current && h.key === `l-${current}` ? " ac-here" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(h)}
              >
                <NplCrest slug={h.crest} name={h.label} size={28} />
                <span className="ac-rank ec-rank">{h.tag}</span>
                <span className="ac-name">{h.label}</span>
                <small className="ec-meta">{h.meta}</small>
              </li>
            ))}
          {!wall.unlocked && all.length > shown.length && <WallRow total={all.length} onOpen={() => wall.open()} />}
          </ul>
        )}
      </div>
      <button type="submit" className="ac-go">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Find
      </button>
      {miss && !open && <p className="ac-miss" role="status">No league or club found</p>}
    </form>
  );
}
