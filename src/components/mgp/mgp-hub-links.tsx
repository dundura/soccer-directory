"use client";
// Hub page cards with a search box (Neil 2026-12-25: "needs to be searchable too").
// The full list is server-rendered; typing filters the cards in place.
import { useState } from "react";
import { MgpIcon } from "./mgp-icon";

export type HubLink = { href: string; label: string; blurb?: string; icon: string };

export function MgpHubLinks({ links, placeholder }: { links: HubLink[]; placeholder: string }) {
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
        <p className="text-[17px] text-[#52667b] mt-2">Nothing matches that. Try another word.</p>
      )}
    </>
  );
}
