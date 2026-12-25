"use client";

// The one search + filter bar for list pages (Neil 2026-12-25: "all these need easy filters and search").
// Same look as the trainers/camps directory bar: a search box, up to 3 dropdowns (a Filters button on
// phones), removable chips for active filters. DirectoryView and ResourceSearch both use it.
import type { ReactNode } from "react";
import { Icon } from "./icon";

export type ToolbarFilter = {
  key: string;
  label: string;            // accessible label, e.g. "State"
  allLabel: string;         // first option, e.g. "All states"
  options: (string | { value: string; label: string })[];
};

export const optionsOf = (f: ToolbarFilter) => f.options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));

type Props = {
  nounPlural: string;
  search: string;
  onSearch: (v: string) => void;
  placeholder?: string;
  filters: ToolbarFilter[];
  values: Record<string, string>;
  onChange: (key: string, v: string) => void;
  filtersOpen: boolean;
  onToggleFilters: () => void;
};

export function FilterToolbar({ nounPlural, search, onSearch, placeholder, filters, values, onChange, filtersOpen, onToggleFilters }: Props) {
  const activeChips = filters.filter((f) => values[f.key]).map((f) => ({
    key: f.key, label: optionsOf(f).find((o) => o.value === values[f.key])?.label || values[f.key],
  }));
  return (
    <>
      <form className="sn-toolbar" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="sn-findbox">
          <div className="sn-searchshell">
            <label className="sn-entry">
              <Icon name="search" size={20} />
              <span className="sn-sr">Search {nounPlural}</span>
              <input type="search" value={search} onChange={(e) => onSearch(e.target.value)} placeholder={placeholder || "Search by name, city or state"} />
            </label>
          </div>
        </div>
        {filters.length > 0 && (
          <button type="button" className="sn-btn sn-secondary sn-filtertoggle" aria-expanded={filtersOpen} aria-controls="sn-filters" onClick={onToggleFilters}>
            <Icon name="sliders" size={18} /> Filters{activeChips.length ? ` (${activeChips.length})` : ""}
          </button>
        )}
        {filters.length > 0 && (
          <div id="sn-filters" className={`sn-filters ${filtersOpen ? "sn-open" : ""}`}>
            {filters.map((f) => (
              <label key={f.key} className="sn-choose">
                <span className="sn-sr">{f.label}</span>
                <select value={values[f.key] || ""} onChange={(e) => onChange(f.key, e.target.value)}>
                  <option value="">{f.allLabel}</option>
                  {optionsOf(f).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <Icon name="chevron-down" size={16} />
              </label>
            ))}
          </div>
        )}
      </form>

      {activeChips.length > 0 && (
        <div className="sn-activefilters">
          {activeChips.map((c) => (
            <button key={c.key} type="button" onClick={() => onChange(c.key, "")} aria-label={`Remove filter ${c.label}`}>
              {c.label} <Icon name="x" size={15} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** "12 podcasts" plus a Reset link while a search or filter is on. */
export function ResultCount({ count, noun, nounPlural, extra, onReset }: { count: number; noun: string; nounPlural: string; extra?: ReactNode; onReset?: () => void }) {
  return (
    <strong aria-live="polite">
      {count} {count === 1 ? noun : nounPlural}
      {extra}
      {onReset && <> <button type="button" className="sn-reset ml-3" onClick={onReset}>Reset</button></>}
    </strong>
  );
}

/** Filters worth showing: a dropdown with fewer than 2 real choices is left out. */
export function usefulFilters<T extends ToolbarFilter>(filters: T[]): T[] {
  return filters.filter((f) => f.options.length >= 2);
}
