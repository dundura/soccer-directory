"use client";

import { useEffect, useRef, useState } from "react";

type Pick = { id: string; slug: string; name: string; city: string; state: string; logo?: string; mine: boolean };

/** Team name box in the one listing form (Neil 2026-12-17): type the name; if the team is already on
 *  Soccer Near Me, pick it and the listing links to that profile. If not, the profile is made for
 *  them when they publish. No second form. */
export function TeamNamePicker({ value, teamId, onChange, inputClass, labelClass }: {
  value: string; teamId: string; onChange: (name: string, teamId: string) => void; inputClass: string; labelClass: string;
}) {
  const [list, setList] = useState<Pick[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (teamId) return;
    const t = setTimeout(() => {
      fetch(`/api/guest-play/teams?q=${encodeURIComponent(value)}`).then((r) => (r.ok ? r.json() : [])).then(setList).catch(() => setList([]));
    }, 200);
    return () => clearTimeout(t);
  }, [value, teamId]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={box} className="relative">
      <label htmlFor="teamName" className={labelClass}>Team name</label>
      <input id="teamName" required maxLength={120} autoComplete="off" value={value} className={inputClass} placeholder="e.g. Terryville Scorpions 2012 Girls"
        onFocus={() => setOpen(true)}
        onChange={(e) => { onChange(e.target.value, ""); setOpen(true); }} />
      {teamId ? (
        <p className="mt-1 text-[14px] font-semibold text-green-700">✓ Linked to your team profile. This listing shows on your team page too.</p>
      ) : value.trim().length >= 2 ? (
        <p className="mt-1 text-[14px] text-muted">New team? We&apos;ll make its team page for you when you publish.</p>
      ) : null}
      {open && !teamId && list.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-gray-200 bg-white shadow-lg">
          {list.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => { onChange(t.name, t.id); setOpen(false); }}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-[#EAF1F8]">
                {t.logo ? <img src={t.logo} alt="" className="h-8 w-8 rounded object-cover" /> : <span className="flex h-8 w-8 items-center justify-center rounded bg-[#EAF1F8] text-[13px] font-bold text-primary">{t.name.slice(0, 1)}</span>}
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-bold text-primary">{t.name}</span>
                  <span className="block text-[13px] text-muted">{[t.city, t.state].filter(Boolean).join(", ")}{t.mine ? " · Your team" : ""}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
