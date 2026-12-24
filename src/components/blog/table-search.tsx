"use client";

import { useEffect } from "react";

// Type-to-filter box over article tables marked <table data-searchable> (Neil 2026-12-24, HBCU
// soccer programs table). Works with TablePager: while a search is typed, every matching row shows and
// the pager hides; clearing the box hands the rows back to the pager (it redraws on "bl-sorted").
// Optional chips: data-chips="Men's|Women's|NCAA D1" adds one-tap filters that fill the box.
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9&]+/g, " ").trim();

function wire(table: HTMLTableElement): () => void {
  const body = table.tBodies[0];
  if (!body || table.dataset.searching) return () => {};
  table.dataset.searching = "1";
  const box = document.createElement("div");
  box.className = "bl-tsearch";
  const id = `bl-ts-${Math.random().toString(36).slice(2, 8)}`;
  const label = document.createElement("label");
  label.htmlFor = id;
  label.textContent = table.dataset.searchLabel || "Search the table";
  const input = document.createElement("input");
  input.type = "search";
  input.id = id;
  input.autocomplete = "off";
  input.placeholder = table.dataset.searchPlaceholder || "Type a name, state or conference";
  const count = document.createElement("span");
  count.className = "bl-tcount";
  count.setAttribute("aria-live", "polite");
  box.append(label, input, count);
  const chips = (table.dataset.chips || "").split("|").map((c) => c.trim()).filter(Boolean);
  const chipBtns: HTMLButtonElement[] = [];
  if (chips.length) {
    const row = document.createElement("div");
    row.className = "bl-tchips";
    for (const c of chips) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = c;
      b.setAttribute("aria-pressed", "false");
      b.onclick = () => {
        input.value = norm(input.value) === norm(c) ? "" : c;
        run();
        input.focus();
      };
      chipBtns.push(b);
      row.append(b);
    }
    box.append(row);
  }
  const scroller = table.closest(".bl-table-wrap, .table-wrap") || table;
  scroller.before(box);
  const text = new Map<HTMLTableRowElement, string>();
  // A row's data-search adds extra words (e.g. the full state name next to "TX").
  Array.from(body.rows).forEach((r) => text.set(r, norm(`${r.textContent || ""} ${r.dataset.search || ""}`)));

  function run() {
    const words = norm(input.value).split(" ").filter(Boolean);
    const pager = scroller.nextElementSibling as HTMLElement | null;
    const hasPager = !!pager?.classList.contains("bl-pager");
    chipBtns.forEach((b) => b.setAttribute("aria-pressed", String(!!words.length && norm(b.textContent || "") === words.join(" "))));
    if (!words.length) {
      count.textContent = "";
      if (hasPager) { pager!.hidden = false; table.dispatchEvent(new CustomEvent("bl-sorted")); }
      else Array.from(body.rows).forEach((r) => (r.style.display = ""));
      return;
    }
    let n = 0;
    Array.from(body.rows).forEach((r) => {
      const hay = ` ${text.get(r) ?? norm(r.textContent || "")} `;
      const hit = words.every((w) => hay.includes(` ${w}`) || (w.length > 2 && hay.includes(w)));
      r.style.display = hit ? "" : "none";
      if (hit) n++;
    });
    if (hasPager) pager!.hidden = true;
    count.textContent = n === 1 ? "1 match" : `${n} matches`;
  }
  // A sort makes the pager redraw its page; keep the typed filter on top of it.
  const resort = () => { if (norm(input.value)) run(); };
  input.addEventListener("input", run);
  table.addEventListener("bl-sorted", resort);
  return () => {
    input.removeEventListener("input", run);
    table.removeEventListener("bl-sorted", resort);
    box.remove();
    Array.from(body.rows).forEach((r) => (r.style.display = ""));
    delete table.dataset.searching;
  };
}

export function TableSearch() {
  useEffect(() => {
    // After TablePager (same commit), so the pager bar already sits after the table.
    const cleanups: (() => void)[] = [];
    const t = window.setTimeout(() => {
      document.querySelectorAll<HTMLTableElement>(".bl-story table[data-searchable]").forEach((tb) => cleanups.push(wire(tb)));
    }, 0);
    return () => { window.clearTimeout(t); cleanups.forEach((f) => f()); };
  }, []);
  return null;
}
