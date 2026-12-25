"use client";
// Hub page cards with a search box (Neil 2026-12-25: "needs to be searchable too").
// The full list is server-rendered; typing filters the cards in place.
// With `searchInside` (the /resources hub only, Neil 2026-12-25), it also searches inside the pages
// (trainers, books, podcasts ...) via /api/resources/search and lists those matches under the cards.
import { useEffect, useState } from "react";
import { MgpIcon } from "./mgp-icon";
import type { ResourceHit } from "@/lib/resources-search";

export type HubLink = { href: string; label: string; blurb?: string; icon: string };

export function MgpHubLinks({ links, placeholder, searchInside = false }: { links: HubLink[]; placeholder: string; searchInside?: boolean }) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = words.length
    ? links.filter((l) => {
        const text = `${l.label} ${l.blurb ?? ""}`.toLowerCase();
        return words.every((w) => text.includes(w));
      })
    : links;
  return (
    <>
      <div className="relative mb-5 max-w-xl">
        <MgpIcon name="search" size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#90a5bb] pointer-events-none" />
        <label htmlFor="hub-search" className="sr-only">Search</label>
        <input id="hub-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder}
          className="w-full h-12 pl-12 pr-4 rounded-[12px] border border-[#dce4eb] bg-white text-[17px] text-[#0f3154] outline-none focus:border-[#90a5bb]" />
      </div>
      {words.length > 0 && (
        <p className="text-[15px] text-[#52667b] mb-3" aria-live="polite">
          {shown.length} {shown.length === 1 ? "result" : "results"} ·{" "}
          <button type="button" onClick={() => setQ("")} className="text-[#c32933] font-semibold">Reset</button>
        </p>
      )}
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {shown.map((l) => (
          <li key={l.href}>
            <a href={l.href} className="group flex items-center gap-4 h-full min-h-[96px] p-5 rounded-[14px] bg-white border border-[#dce4eb] shadow-[0_3px_9px_#19375208] text-[#0f3154] no-underline hover:border-[#90a5bb]">
              <span className="flex-none grid place-items-center w-12 h-12 rounded-full bg-[#fdecec] text-[#dc373e]">
                <MgpIcon name={l.icon} size={24} />
              </span>
              <span className="flex-1 min-w-0">
                <b className="block text-[19px] leading-tight group-hover:text-[#c32933]">{l.label}</b>
                <small className="block text-[15px] text-[#52667b] mt-1">{l.blurb}</small>
              </span>
              <MgpIcon name="chevron-right" size={20} className="flex-none text-[#90a5bb]" />
            </a>
          </li>
        ))}
      </ul>
      {words.length > 0 && shown.length === 0 && (
        <p className="text-[17px] text-[#52667b] mt-2">{searchInside ? "No pages match that." : "Nothing matches that. Try another word."}</p>
      )}
      {searchInside && <InsideResults q={q} />}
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
