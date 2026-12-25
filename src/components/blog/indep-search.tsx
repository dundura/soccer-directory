"use client";

// Independent MLS NEXT academy search (Neil 2026-12-24): free-type autocomplete like the MLS and world
// academy searches. Typing shows matching clubs (rank, name, city); picking one opens its club profile.
// Each result shows the club crest (initials when there is none). "Find" with nothing typed goes to the ranking table. Used in the pillar hero, on the top-10 guides and
// on every club profile page.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { WallRow, useSignupWall } from "@/components/mgp/guest-guide";
import { INDEP_CLUBS, INDEP_PILLAR_SLUG, INDEP_RANKING_ID, indepCrest, indepProfilePath, type IndepClub } from "@/data/mlsnext-independent";
import { IndepCrest as ClubCrest } from "./indep-crest";
import "./academy-search.css";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Name starting with the text first, then a word in the name, then city or state. */
function matches(q: string): IndepClub[] {
  const t = norm(q);
  if (!t) return INDEP_CLUBS;
  const score = (a: IndepClub) => {
    const n = norm(`${a.n} ${a.alt ?? ""}`);
    if (n.startsWith(t)) return 0;
    if (n.split(" ").some((w) => w.startsWith(t))) return 1;
    if (norm(a.l).split(" ").some((w) => w.startsWith(t)) || norm(a.st).startsWith(t)) return 2;
    if (n.includes(t)) return 3;
    return 9;
  };
  return INDEP_CLUBS.map((a) => ({ a, s: score(a) })).filter((x) => x.s < 9).sort((x, y) => x.s - y.s || x.a.r - y.a.r).map((x) => x.a);
}

export function IndepSearch({ compact = false, current }: { compact?: boolean; current?: string }) {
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

  function openGuide(a: IndepClub) {
    setText(a.n);
    setOpen(false);
    window.location.href = indepProfilePath(a.slug);
  }

  function toRanking() {
    const el = window.location.pathname.endsWith(`/blog/${INDEP_PILLAR_SLUG}`) ? document.getElementById(INDEP_RANKING_ID) : null;
    setOpen(false);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", `#${INDEP_RANKING_ID}`);
    } else window.location.href = `/blog/${INDEP_PILLAR_SLUG}#${INDEP_RANKING_ID}`;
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
      aria-label="Find an independent MLS NEXT academy"
      onSubmit={(e) => { e.preventDefault(); find(); }}
    >
      <div className="ac-field">
        <svg className="ac-shield" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M12 2.8 4.5 5.6v5.6c0 4.7 3.1 8.6 7.5 10 4.4-1.4 7.5-5.3 7.5-10V5.6L12 2.8Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        <label className="ac-label" htmlFor={`${id}-in`}>Club</label>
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
          placeholder="Type a club, city or state (e.g. Cedar Stars)"
          onChange={(e) => { setText(e.target.value); setActive(e.target.value.trim() ? 0 : -1); setMiss(false); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => { if (!formRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
          onKeyDown={onKey}
        />
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label="Independent MLS NEXT academies">
            {shown.length === 0 && <li className="ac-none" aria-live="polite">{miss ? "No club found" : `No club matches “${text}”`}</li>}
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
                <ClubCrest src={indepCrest(a.slug)} name={a.n} size={24} />
                <span className="ac-rank ec-rank">#{a.r}</span>
                <span className="ac-name">{a.n}</span>
                <small className="ec-meta">{a.l}</small>
              </li>
            ))}
          {!wall.unlocked && all.length > shown.length && <WallRow total={all.length} onOpen={() => wall.open()} />}
          </ul>
        )}
      </div>
      <button type="submit" className="ac-go">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        Find a club
      </button>
      {miss && !open && <p className="ac-miss" role="status">No club found</p>}
    </form>
  );
}
