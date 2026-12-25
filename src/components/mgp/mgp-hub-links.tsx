"use client";
// Hub page links (Neil 2026-12-25), with the Free Resource Hub toolbar next to the search box:
// Grid / List / Table views (remembered on this device, or ?view=), Saved bookmarks and Reset.
// Every link is server-rendered in every view; search and Saved only hide the ones that don't match.
// With `searchInside` (the /resources hub only, Neil 2026-12-25), it also searches inside the pages
// (trainers, books, podcasts ...) via /api/resources/search and lists those matches under the cards.
import { useEffect, useState } from "react";
import { MgpIcon } from "./mgp-icon";
import type { ResourceHit } from "@/lib/resources-search";

export type HubLink = { href: string; label: string; blurb?: string; icon: string; image?: string };

/** How many links show as big photo tiles in Grid view (matches NAV_TOP in mgp-nav). */
const TOP = 3;
const VIEW_KEY = "mgp.hubView.v1";
const SAVED_KEY = "mgp.hubSaved.v1";
const VIEWS = ["grid", "list", "table"] as const;
type View = (typeof VIEWS)[number];
const VIEW_ICON: Record<View, string> = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  list: "M3 4h5v5H3zM3 15h5v5H3zM12 6h9M12 17h9",
  table: "M2 4h20v16H2zM2 10h20M2 15h20M10 10v10",
};
const cap = (v: string) => v[0]!.toUpperCase() + v.slice(1);

/** "Tournaments near you" -> "Tournaments near" + red "you." (tile headings end with a period). */
function TileTitle({ label }: { label: string }) {
  const i = label.lastIndexOf(" ");
  const end = label.endsWith(".") ? "" : ".";
  return i < 0 ? <em>{label}{end}</em> : <>{label.slice(0, i)} <em>{label.slice(i + 1)}{end}</em></>;
}

function Art({ l }: { l: HubLink }) {
  return l.image ? (
    <img className="mh-photo" src={l.image} alt="" width={960} height={540} loading="lazy" decoding="async" />
  ) : (
    <span className="mh-photo mh-noimg"><MgpIcon name={l.icon} size={40} /></span>
  );
}

function ViewIcon({ v }: { v: View }) {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={VIEW_ICON[v]} />
    </svg>
  );
}

function BookmarkIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 3.5h11v17L12 16.6l-5.5 3.9Z" />
    </svg>
  );
}

export function MgpHubLinks({ links, placeholder, searchInside = false }: { links: HubLink[]; placeholder: string; searchInside?: boolean }) {
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("grid");
  const [saved, setSaved] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    try {
      const v = new URLSearchParams(location.search).get("view") || localStorage.getItem(VIEW_KEY);
      if (VIEWS.includes(v as View)) setView(v as View);
    } catch { /* grid */ }
    try {
      const ids = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
      if (Array.isArray(ids)) setSaved(ids.filter((x): x is string => typeof x === "string"));
    } catch { /* nothing saved */ }
  }, []);

  function pickView(v: View) {
    setView(v);
    try { localStorage.setItem(VIEW_KEY, v); } catch { /* this visit only */ }
  }
  function toggleSaved(l: HubLink) {
    const on = saved.includes(l.href);
    const next = on ? saved.filter((x) => x !== l.href) : [...saved, l.href];
    setSaved(next);
    let msg = `${l.label} ${on ? "removed from saved." : "saved on this device."}`;
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch { if (!on) msg = `${l.label} saved for this visit only.`; }
    setAnnounce(msg);
  }
  function reset() { setQ(""); setSavedOnly(false); pickView("grid"); }

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (l: HubLink) => {
    if (savedOnly && !saved.includes(l.href)) return false;
    const text = `${l.label} ${l.blurb ?? ""}`.toLowerCase();
    return words.every((w) => text.includes(w));
  };
  const filtered = words.length > 0 || savedOnly;
  const count = links.filter(match).length;
  const top = links.slice(0, TOP);
  const more = links.slice(TOP);
  const topShown = top.filter(match).length;
  const moreShown = more.filter(match).length;

  const flag = (l: HubLink, extra = "") => {
    const on = saved.includes(l.href);
    return (
      <button type="button" className={`mh-flag${on ? " on" : ""} ${extra}`} aria-pressed={on}
        aria-label={`${on ? "Remove" : "Save"} ${l.label}`} onClick={() => toggleSaved(l)}><BookmarkIcon /></button>
    );
  };

  return (
    <>
      <div className="mh-wrap mh-toolbar">
        <form className="mh-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <MgpIcon name="search" size={19} />
          <label htmlFor="hub-search" className="sr-only">Search</label>
          <input id="hub-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} enterKeyHint="search" />
          {q && <button type="button" className="mh-clear" aria-label="Clear search" onClick={() => setQ("")}><MgpIcon name="x" size={18} /></button>}
        </form>
        <div className="mh-modes" role="group" aria-label="View">
          {VIEWS.map((v) => (
            <button type="button" key={v} aria-pressed={view === v} aria-label={cap(v)} onClick={() => pickView(v)}>
              <ViewIcon v={v} /><span>{cap(v)}</span>
            </button>
          ))}
        </div>
        {(filtered || view !== "grid") && <button type="button" className="mh-reset" onClick={reset}>Reset</button>}
        <button type="button" className={`mh-saved${savedOnly ? " on" : ""}`} aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)}>
          <BookmarkIcon /><span>Saved{saved.length ? ` ${saved.length}` : ""}</span>
        </button>
      </div>
      <div className="sr-only" role="status" aria-live="polite">{announce}{filtered ? ` ${count} ${count === 1 ? "result" : "results"}.` : ""}</div>

      {/* Grid: the top 3 as big photo tiles, the rest as photo cards. */}
      <div hidden={view !== "grid"}>
        <div className="mh-wrap mh-tiles" hidden={topShown === 0}>
          {top.map((l) => (
            <div key={l.href} className="mh-tilebox" hidden={!match(l)}>
              <a href={l.href} className="mh-tile">
                <Art l={l} />
                <span className="mh-tiletitle"><TileTitle label={l.label} /></span>
                {l.blurb && <span className="mh-tileline">{l.blurb}</span>}
                <span className="mh-go"><MgpIcon name="arrow-right" size={22} /></span>
              </a>
              {flag(l, "mh-flagtile")}
            </div>
          ))}
        </div>
        {more.length > 0 && (
          <div className="mh-band" hidden={moreShown === 0}>
            <ul className="mh-wrap mh-cards">
              {more.map((l) => (
                <li key={l.href} hidden={!match(l)}>
                  <a href={l.href} className="mh-card">
                    <Art l={l} />
                    <span className="mh-cardtext">
                      <b>{l.label}</b>
                      {l.blurb && <small>{l.blurb}</small>}
                    </span>
                  </a>
                  {flag(l, "mh-flagcard")}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* List */}
      <ul className="mh-wrap mh-list" hidden={view !== "list" || count === 0}>
        {links.map((l) => (
          <li key={l.href} className="mh-line" hidden={!match(l)}>
            <a href={l.href} className="mh-thumb" tabIndex={-1} aria-hidden="true"><Art l={l} /></a>
            <span className="mh-name"><a href={l.href}><b>{l.label}</b></a>{l.blurb && <small>{l.blurb}</small>}</span>
            {flag(l)}
            <a href={l.href} className="mh-open">Open<span className="sr-only"> {l.label}</span></a>
          </li>
        ))}
      </ul>

      {/* Table */}
      <div className="mh-wrap mh-table" hidden={view !== "table" || count === 0}>
        <table>
          <thead><tr><th scope="col">Page</th><th scope="col" className="mh-wide">About</th><th scope="col">Save</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
          <tbody>
            {links.map((l) => (
              <tr key={l.href} hidden={!match(l)}>
                <th scope="row"><a href={l.href}>{l.label}</a>{l.blurb && <small>{l.blurb}</small>}</th>
                <td className="mh-wide">{l.blurb}</td>
                <td>{flag(l)}</td>
                <td><a href={l.href} className="mh-open">Open<span className="sr-only"> {l.label}</span></a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered && count === 0 && (
        <p className="mh-wrap mh-empty">
          {savedOnly && !saved.length ? "Tap the bookmark on any page to save it here."
            : searchInside ? "No pages match that." : "Nothing matches that. Try another word."}
        </p>
      )}
      {searchInside && <div className="mh-wrap"><InsideResults q={q} /></div>}
      <div className="mh-end" />
    </>
  );
}

/** Matches from inside the resource pages, fetched after a short pause in typing (2+ characters). */
function InsideResults({ q }: { q: string }) {
  const term = q.trim();
  const [state, setState] = useState<{ term: string; hits: ResourceHit[] | null; failed?: boolean }>({ term: "", hits: null });
  useEffect(() => {
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/resources/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d: { results?: ResourceHit[] }) => setState({ term, hits: d.results ?? [] }))
        .catch(() => { if (!ctrl.signal.aborted) setState({ term, hits: [], failed: true }); });
    }, 300);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [term]);
  if (term.length < 2) return null;
  const ready = state.term === term && state.hits !== null;
  const hits = ready ? state.hits! : [];
  return (
    <section className="mt-8" aria-labelledby="hub-inside-results">
      <h2 id="hub-inside-results" className="text-2xl font-bold text-[#0f3154] mb-1">Results.</h2>
      <p className="text-[15px] text-[#52667b] mb-3" aria-live="polite">
        {!ready ? "Searching..." : state.failed ? "Search isn't working right now. Try again soon."
          : hits.length === 0 ? "Nothing matches that. Try another word."
          : `${hits.length} ${hits.length === 1 ? "result" : "results"}`}
      </p>
      {hits.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {hits.map((h) => (
            <li key={h.href}>
              <a href={h.href} {...(h.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group flex items-center gap-4 h-full min-h-[84px] p-4 rounded-[14px] bg-white border border-[#dce4eb] shadow-[0_3px_9px_#19375208] text-[#0f3154] no-underline hover:border-[#90a5bb]">
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-bold uppercase tracking-wide text-[#dc373e]">{h.type}</span>
                  <b className="block text-[18px] leading-tight group-hover:text-[#c32933]">{h.title}</b>
                  {h.line && <small className="block text-[15px] text-[#52667b] mt-1 truncate">{h.line}</small>}
                </span>
                <MgpIcon name="chevron-right" size={20} className="flex-none text-[#90a5bb]" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
