"use client";

// MLS academy search (Neil 2026-12-23/24): free-type autocomplete. Typing shows matching clubs
// (crest, name, rank); picking one opens its MyGuestPlayers guide. "Find a guide" opens the best
// match, or with nothing typed goes to the full ranking table on the pillar post. No native select.
// Used in the pillar hero and, compact, near the top of each of the 30 club guides.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { WallRow, useSignupWall } from "@/components/mgp/guest-guide";
import { MLS_ACADEMIES, MLS_PILLAR_SLUG, MLS_RANKING_ID, type MlsAcademy } from "@/data/mls-academies";
import "./academy-search.css";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Clubs matching the typed text: name or city starting with it first, then anywhere in the name. */
function matches(q: string): MlsAcademy[] {
  const t = norm(q);
  if (!t) return MLS_ACADEMIES;
  const score = (a: MlsAcademy) => {
    const n = norm(a.name), c = norm(a.club.replace(/-/g, " "));
    if (n.startsWith(t) || c.startsWith(t)) return 0;
    if (n.split(" ").some((w) => w.startsWith(t))) return 1;
    if (n.includes(t) || c.includes(t)) return 2;
    return 9;
  };
  return MLS_ACADEMIES.map((a) => ({ a, s: score(a) })).filter((x) => x.s < 9).sort((x, y) => x.s - y.s || x.a.rank - y.a.rank).map((x) => x.a);
}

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
  const formRef = useRef<HTMLFormElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [miss, setMiss] = useState(false);
  const all = useMemo(() => matches(text), [text]);
  // Sign-up wall (Neil 2026-12-25): the first 3 matches, then "Sign up free to see all N results."
  const wall = useSignupWall();
  const shown = wall.unlocked ? all : all.slice(0, 3);

  // Close the list on a tap or click anywhere outside the search (works the same on iOS Safari).
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!formRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function openGuide(a: MlsAcademy) {
    setText(a.name);
    setOpen(false);
    window.location.href = `/blog/${a.slug}`;
  }

  function toRanking() {
    const onPillar = window.location.pathname.endsWith(`/blog/${MLS_PILLAR_SLUG}`);
    const el = onPillar ? document.getElementById(MLS_RANKING_ID) : null;
    if (el) {
      setOpen(false);
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${MLS_RANKING_ID}`);
    } else window.location.href = `/blog/${MLS_PILLAR_SLUG}#${MLS_RANKING_ID}`;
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
      aria-label="Find an MLS academy guide"
      onSubmit={(e) => { e.preventDefault(); find(); }}
    >
      <div className="ac-field">
        <Shield />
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
          aria-activedescendant={open && active >= 0 && shown[active] ? `${id}-${shown[active].club}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          value={text}
          placeholder="Type a club (e.g. Charlotte)"
          onChange={(e) => { setText(e.target.value); setActive(e.target.value.trim() ? 0 : -1); setMiss(false); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => { if (!formRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
          onKeyDown={onKey}
        />
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label="MLS academies">
            {shown.length === 0 && <li className="ac-none" aria-live="polite">{miss ? "No club found" : `No club matches “${text}”`}</li>}
            {shown.map((a, i) => (
              <li
                key={a.slug}
                id={`${id}-${a.club}`}
                role="option"
                tabIndex={-1}
                aria-selected={i === active}
                className={`${i === active ? "ac-on" : ""}${a.slug === current ? " ac-here" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => openGuide(a)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.crest} alt="" width={28} height={28} loading="lazy" decoding="async" />
                <span className="ac-name">{a.name}</span>
                <span className="ac-rank">#{a.rank}</span>
              </li>
            ))}
          {!wall.unlocked && all.length > shown.length && <WallRow total={all.length} onOpen={() => wall.open()} />}
          </ul>
        )}
      </div>
      <button type="submit" className="ac-go">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Find a guide
      </button>
      {miss && !open && <p className="ac-miss" role="status">No club found</p>}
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
