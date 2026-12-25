"use client";

// ECNL club search (Neil 2026-12-24): free-type autocomplete like the MLS academy search. Typing
// shows matching clubs (rank, name, state · conference); picking one opens the club's profile page
// (/ecnl/<side>/<club>, Neil 2026-12-24). "Find" with nothing typed goes to the ranking table, or to
// the pillar post when the search sits on a profile page.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { WallRow, useSignupWall } from "@/components/mgp/guest-guide";
import type { EcnlClub } from "@/data/ecnl-clubs";
import { ClubCrest } from "./club-crest";
import "./academy-search.css";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Name starting with the text first, then a word in the name, then state, conference or anywhere. */
function matches(clubs: EcnlClub[], q: string): EcnlClub[] {
  const t = norm(q);
  if (!t) return clubs;
  const score = (c: EcnlClub) => {
    const n = norm(c[1]);
    if (n.startsWith(t)) return 0;
    if (n.split(" ").some((w) => w.startsWith(t))) return 1;
    if (norm(c[2]) === t || norm(c[3]).startsWith(t)) return 2;
    if (n.includes(t)) return 3;
    return 9;
  };
  return clubs.map((c) => ({ c, s: score(c) })).filter((x) => x.s < 9).sort((x, y) => x.s - y.s || x.c[0] - y.c[0]).map((x) => x.c);
}

function jump(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: el.tagName === "TR" ? "center" : "start" });
  history.replaceState(null, "", `#${id}`);
  if (el.tagName === "TR") {
    el.classList.remove("ec-hit");
    void (el as HTMLElement).offsetWidth;
    el.classList.add("ec-hit");
  }
}

/** hrefBase: where a picked club opens (default /ecnl/<side>); the Girls Academy pages pass /girls-academy.
 *  crestBase: folder of <slug>.webp crests shown in the rows (initials for noCrest slugs or a failed load). */
export function EcnlSearch({ clubs, rankingId, label, side, pillarHref, hrefBase, crestBase, noCrest }: { clubs: EcnlClub[]; rankingId: string; label: string; side: "girls" | "boys"; pillarHref?: string; hrefBase?: string; crestBase?: string; noCrest?: string[] }) {
  const id = useId();
  const listId = `${id}-list`;
  const formRef = useRef<HTMLFormElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [miss, setMiss] = useState(false);
  const all = useMemo(() => matches(clubs, text), [clubs, text]);
  // Sign-up wall (Neil 2026-12-25): the first 3 matches, then "Sign up free to see all N results."
  const wall = useSignupWall();
  const shown = wall.unlocked ? all : all.slice(0, 3);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!formRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  function pick(c: EcnlClub) {
    setText(c[1]);
    setOpen(false);
    window.location.href = `${hrefBase ?? `/ecnl/${side}`}/${c[4]}`;
  }

  function find() {
    if (!norm(text)) {
      setOpen(false);
      if (pillarHref) window.location.href = `${pillarHref}#${rankingId}`;
      else jump(rankingId);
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
    <form ref={formRef} className="ac-search" role="search" aria-label={`Find ${/^[AEIOU]/.test(label) ? "an" : "a"} ${label} club`} onSubmit={(e) => { e.preventDefault(); find(); }}>
      <div className="ac-field">
        <svg className="ac-shield" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M12 2.5 4.5 5.4v5.8c0 4.6 3.1 8.6 7.5 10.3 4.4-1.7 7.5-5.7 7.5-10.3V5.4L12 2.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="m8.6 12 2.4 2.4 4.4-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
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
          aria-activedescendant={open && active >= 0 && shown[active] ? `${id}-${shown[active][4]}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          value={text}
          placeholder="Type a club or state"
          onChange={(e) => { setText(e.target.value); setActive(e.target.value.trim() ? 0 : -1); setMiss(false); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => { if (!formRef.current?.contains(e.relatedTarget as Node)) setOpen(false); }}
          onKeyDown={onKey}
        />
        {open && (
          <ul id={listId} className="ac-list" role="listbox" aria-label={`${label} clubs`}>
            {shown.length === 0 && <li className="ac-none" aria-live="polite">{miss ? "No club found" : `No club matches “${text}”`}</li>}
            {shown.map((c, i) => (
              <li
                key={c[4]}
                id={`${id}-${c[4]}`}
                role="option"
                tabIndex={-1}
                aria-selected={i === active}
                className={i === active ? "ac-on" : ""}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(c)}
              >
                <span className="ac-rank ec-rank">#{c[0]}</span>
                {crestBase && <ClubCrest className="wh-crest" src={noCrest?.includes(c[4]) ? "" : `${crestBase}/${c[4]}.webp`} name={c[1]} size={24} />}
                <span className="ac-name">{c[1]}</span>
                <small className="ec-meta">{[c[2], c[3]].filter(Boolean).join(" · ")}</small>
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
      {miss && !open && <p className="ac-miss" role="status">No club found</p>}
    </form>
  );
}
