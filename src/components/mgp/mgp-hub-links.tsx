"use client";
// Hub page cards with a search box (Neil 2026-12-25: "needs to be searchable too").
// The full list is server-rendered; typing filters the cards in place.
// With `searchInside` (the /resources hub only, Neil 2026-12-25), it also searches inside the pages
// (trainers, books, podcasts ...) via /api/resources/search and lists those matches under the cards.
import { useEffect, useState } from "react";
import { MgpIcon } from "./mgp-icon";
import type { ResourceHit } from "@/lib/resources-search";

export type HubLink = { href: string; label: string; blurb?: string; icon: string; image?: string };

/** How many links show as big photo tiles before the "More." cards (matches NAV_TOP in mgp-nav). */
const TOP = 3;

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

export function MgpHubLinks({ links, placeholder, searchInside = false }: { links: HubLink[]; placeholder: string; searchInside?: boolean }) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (l: HubLink) => {
    const text = `${l.label} ${l.blurb ?? ""}`.toLowerCase();
    return words.every((w) => text.includes(w));
  };
  const count = words.length ? links.filter(match).length : links.length;
  const top = links.slice(0, TOP);
  const more = links.slice(TOP);
  const topShown = top.filter(match).length;
  const moreShown = more.filter(match).length;
  return (
    <>
      <div className="mh-wrap mh-toolbar">
        <form className="mh-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <MgpIcon name="search" size={19} />
          <label htmlFor="hub-search" className="sr-only">Search</label>
          <input id="hub-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} enterKeyHint="search" />
          {q && <button type="button" className="mh-clear" aria-label="Clear search" onClick={() => setQ("")}><MgpIcon name="x" size={18} /></button>}
        </form>
        {words.length > 0 && (
          <p className="mh-count" aria-live="polite">
            {count} {count === 1 ? "result" : "results"} · <button type="button" onClick={() => setQ("")}>Reset</button>
          </p>
        )}
      </div>

      {/* Every link stays in the server HTML; search only hides the ones that don't match. */}
      <div className="mh-wrap mh-tiles" hidden={topShown === 0}>
        {top.map((l) => (
          <a key={l.href} href={l.href} className="mh-tile" hidden={!match(l)}>
            <Art l={l} />
            <span className="mh-tiletitle"><TileTitle label={l.label} /></span>
            {l.blurb && <span className="mh-tileline">{l.blurb}</span>}
            <span className="mh-go"><MgpIcon name="arrow-right" size={22} /></span>
          </a>
        ))}
      </div>

      {more.length > 0 && (
        <section className="mh-band" aria-labelledby="hub-more" hidden={moreShown === 0}>
          <div className="mh-wrap">
            <h2 id="hub-more" className="mh-bandtitle">{words.length ? <>Search <em>results.</em></> : <>More <em>to explore.</em></>}</h2>
            <ul className="mh-cards">
              {more.map((l) => (
                <li key={l.href} hidden={!match(l)}>
                  <a href={l.href} className="mh-card">
                    <Art l={l} />
                    <span className="mh-cardtext">
                      <b>{l.label}</b>
                      {l.blurb && <small>{l.blurb}</small>}
                    </span>
                    <span className="mh-cardgo" aria-hidden="true"><MgpIcon name="chevron-right" size={20} /></span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {words.length > 0 && count === 0 && (
        <p className="mh-wrap mh-empty">{searchInside ? "No pages match that." : "Nothing matches that. Try another word."}</p>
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
