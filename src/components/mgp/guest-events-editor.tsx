"use client";

// "Events" section of the team/club listing form: one short row per event.
// Value is the JSON list of rows (see lib/guest-events-shared.ts).
import { useEffect, useMemo, useState } from "react";
import { AGE_GROUPS, GENDERS, US_STATE_NAMES } from "@/lib/guest-community";
import { LISTING_TITLE_MAX } from "@/lib/listing-text";
import { MAX_EVENTS, blankEvent, validateEvents, type GuestEvent } from "@/lib/guest-events-shared";

const input = "w-full rounded-lg border border-border px-3 py-2 text-[15px] focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent bg-white";
const small = "text-[13px] font-semibold text-primary hover:text-accent disabled:opacity-30 disabled:hover:text-primary";

function parse(value: string | undefined): GuestEvent[] {
  try {
    const v = JSON.parse(value || "[]");
    return Array.isArray(v) ? v.map((e) => ({ ...blankEvent(), ...e, ageGroups: Array.isArray(e?.ageGroups) ? e.ageGroups : [] })) : [];
  } catch {
    return [];
  }
}

export function GuestEventsEditor({ value, onChange, showErrors, listingCity, listingState }: {
  value?: string;
  onChange: (json: string) => void;
  showErrors?: boolean;
  listingCity?: string;
  listingState?: string;
}) {
  const rows = useMemo(() => parse(value), [value]);
  const [more, setMore] = useState<Set<number>>(new Set());
  useEffect(() => {
    if (rows.length === 0) onChange(JSON.stringify([blankEvent()]));
  }, [rows.length, onChange]);
  const errors = showErrors ? validateEvents(rows).errors : {};

  const set = (next: GuestEvent[]) => onChange(JSON.stringify(next));
  const patch = (i: number, p: Partial<GuestEvent>) => set(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...rows];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set(next);
  };
  const defaultPlace = [listingCity, listingState].filter(Boolean).join(", ");

  return (
    <div className="space-y-3" data-guest-events>
      <p className="text-sm text-muted">One row per event. Each open event gets its own card on the board; past and filled events drop off.</p>
      {rows.map((r, i) => {
        const err = errors[i];
        const open = more.has(i) || !!(r.city || r.state || r.level || r.positions || r.originalPostUrl);
        return (
          <fieldset key={i} id={`event-row-${i}`} className={`rounded-xl border p-3 sm:p-4 ${err ? "border-accent bg-accent/5" : "border-border bg-white"}`}>
            <legend className="sr-only">Event {i + 1}</legend>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-[13px] font-bold uppercase tracking-wide text-muted">Event {i + 1}{r.status === "filled" ? " · Filled" : ""}</span>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move event ${i + 1} up`}>Up</button>
                <button type="button" className={small} disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label={`Move event ${i + 1} down`}>Down</button>
                <button type="button" className={small} disabled={rows.length >= MAX_EVENTS} onClick={() => set([...rows.slice(0, i + 1), { ...r, id: "", status: "open" }, ...rows.slice(i + 1)])}>Duplicate</button>
                <button type="button" className={small} disabled={rows.length === 1} onClick={() => set(rows.filter((_, j) => j !== i))}>Remove</button>
              </div>
            </div>
            <div role="radiogroup" aria-label={`Event ${i + 1} type`} className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-semibold text-primary">
              <label className="inline-flex items-center gap-2"><input type="radio" name={`ev-type-${i}`} checked={!r.tryout} onChange={() => patch(i, { tryout: false })} /> Guest players</label>
              <label className="inline-flex items-center gap-2"><input type="radio" name={`ev-type-${i}`} checked={r.tryout} onChange={() => patch(i, { tryout: true })} /> Tryout (permanent spots)</label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_150px_150px] gap-2">
              <input aria-label="Event name" className={input} placeholder="Event name (e.g. Presidents Day Cup)" maxLength={LISTING_TITLE_MAX} value={r.name} onChange={(e) => patch(i, { name: e.target.value })} />
              {r.datesText && !r.startDate ? (
                <input aria-label="Dates" className={`${input} sm:col-span-2`} placeholder="Dates" value={r.datesText} onChange={(e) => patch(i, { datesText: e.target.value })} />
              ) : (
                <>
                  <input aria-label="Start date" type="date" className={input} value={r.startDate} onChange={(e) => patch(i, { startDate: e.target.value, endDate: r.endDate && r.endDate >= e.target.value ? r.endDate : e.target.value })} />
                  <input aria-label="End date" type="date" className={input} min={r.startDate || undefined} value={r.endDate} onChange={(e) => patch(i, { endDate: e.target.value })} />
                </>
              )}
            </div>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-[1fr_130px_120px] gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {r.ageGroups.map((a) => (
                  <button key={a} type="button" onClick={() => patch(i, { ageGroups: r.ageGroups.filter((x) => x !== a) })} className="rounded-full bg-primary px-2.5 py-1 text-[13px] font-bold text-white" aria-label={`Remove ${a}`}>{a} ×</button>
                ))}
                <select aria-label="Add age group" className={`${input} !w-auto`} value="" onChange={(e) => e.target.value && patch(i, { ageGroups: [...r.ageGroups, e.target.value] })}>
                  <option value="">{r.ageGroups.length ? "+ Age group" : "Age group(s)"}</option>
                  {AGE_GROUPS.filter((a) => !r.ageGroups.includes(a)).map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <select aria-label="Gender" className={input} value={r.gender} onChange={(e) => patch(i, { gender: e.target.value })}>
                <option value="">Gender</option>
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
              <select aria-label="Status" className={input} value={r.status} onChange={(e) => patch(i, { status: e.target.value === "filled" ? "filled" : "open" })}>
                <option value="open">Open</option>
                <option value="filled">Filled</option>
              </select>
            </div>
            {open ? (
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input aria-label="City" className={input} placeholder={`City${defaultPlace ? ` (default: ${listingCity || "listing's"})` : ""}`} value={r.city} onChange={(e) => patch(i, { city: e.target.value })} />
                <select aria-label="State" className={input} value={r.state} onChange={(e) => patch(i, { state: e.target.value })}>
                  <option value="">{listingState ? `State (default: ${listingState})` : "State"}</option>
                  {US_STATE_NAMES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input aria-label="Playing level" className={input} placeholder="Playing level (optional)" value={r.level} onChange={(e) => patch(i, { level: e.target.value })} />
                <input aria-label="Positions needed" className={input} placeholder="Positions needed (optional)" value={r.positions} onChange={(e) => patch(i, { positions: e.target.value })} />
                <input aria-label="Facebook link" type="url" className={`${input} sm:col-span-2`} placeholder="Facebook group post link (optional, https://...)" value={r.originalPostUrl} onChange={(e) => patch(i, { originalPostUrl: e.target.value })} />
              </div>
            ) : (
              <button type="button" className="mt-2 text-[13px] font-semibold text-accent hover:underline" onClick={() => setMore(new Set(more).add(i))}>
                + Location, level, positions or Facebook link (optional)
              </button>
            )}
            {err && <p role="alert" className="mt-2 text-sm font-semibold text-accent">{err}</p>}
          </fieldset>
        );
      })}
      {errors[MAX_EVENTS] && <p role="alert" className="text-sm font-semibold text-accent">{errors[MAX_EVENTS]}</p>}
      <button type="button" disabled={rows.length >= MAX_EVENTS} onClick={() => set([...rows, blankEvent()])} className="rounded-lg border-2 border-primary px-4 py-2 text-[15px] font-bold text-primary hover:bg-primary hover:text-white disabled:opacity-40">
        + Add another event
      </button>
    </div>
  );
}
