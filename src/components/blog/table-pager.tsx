"use client";

import { useEffect } from "react";

// Long tables in an article (e.g. the ECNL club rankings, 121+ rows): show 25 rows a page with
// Previous / Next and "View all". Every row stays in the HTML for search engines; only the view changes.
// Tables marked <table data-sortable> also get sortable column headers (Neil 2026-12-24, world
// academies ranking): click a header to sort by it, click again to flip. Sorting goes back to page 1.
const PER = 25;

/** A cell's sort value: data-v if set, else the first number in its text, else its text. */
function cellValue(td: HTMLTableCellElement | undefined): number | string {
  if (!td) return "";
  const raw = td.dataset.v ?? td.textContent ?? "";
  const n = parseFloat(raw.replace(/[^0-9.\-]/g, ""));
  return /\d/.test(raw) && !isNaN(n) ? n : raw.trim().toLowerCase();
}

function makeSortable(table: HTMLTableElement): () => void {
  const head = table.tHead?.rows[0];
  const body = table.tBodies[0];
  if (!head || !body || table.dataset.sorting) return () => {};
  table.dataset.sorting = "1";
  const ths = Array.from(head.cells);
  const original = Array.from(body.rows);
  const buttons: HTMLButtonElement[] = [];
  ths.forEach((th, col) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bl-sort";
    b.innerHTML = `${th.innerHTML}<span aria-hidden="true"></span>`;
    th.textContent = "";
    th.append(b);
    buttons.push(b);
    b.onclick = () => {
      const was = th.getAttribute("aria-sort");
      // Numbers sort high-to-low first (except the rank column), words A-Z first.
      const sample = cellValue(original[0]?.cells[col]);
      const firstDir = typeof sample === "number" && col !== 0 ? "descending" : "ascending";
      const dir = was === firstDir ? (firstDir === "ascending" ? "descending" : "ascending") : firstDir;
      ths.forEach((h) => h.removeAttribute("aria-sort"));
      th.setAttribute("aria-sort", dir);
      const sign = dir === "ascending" ? 1 : -1;
      const rows = Array.from(body.rows);
      rows.sort((a, c) => {
        const x = cellValue(a.cells[col]);
        const y = cellValue(c.cells[col]);
        if (typeof x === "number" && typeof y === "number") return (x - y) * sign;
        if (typeof x === "number") return -1;
        if (typeof y === "number") return 1;
        return x.localeCompare(y) * sign;
      });
      rows.forEach((r) => body.append(r));
      table.dispatchEvent(new CustomEvent("bl-sorted"));
    };
  });
  return () => {
    buttons.forEach((b, i) => { ths[i].innerHTML = b.innerHTML.replace(/<span aria-hidden="true"><\/span>$/, ""); ths[i].removeAttribute("aria-sort"); });
    original.forEach((r) => body.append(r));
    delete table.dataset.sorting;
  };
}

export function TablePager() {
  useEffect(() => {
    const cleanups: (() => void)[] = [];
    document.querySelectorAll<HTMLTableElement>(".bl-story table[data-sortable]").forEach((t) => cleanups.push(makeSortable(t)));
    document.querySelectorAll<HTMLTableElement>(".bl-story table").forEach((table) => {
      const body = table.tBodies[0];
      const count = body ? body.rows.length : 0;
      if (!body || count <= PER || table.dataset.paged) return;
      table.dataset.paged = "1";
      const pages = Math.ceil(count / PER);
      let page = 0;
      let all = false;
      const bar = document.createElement("div");
      bar.className = "bl-pager";
      const prev = document.createElement("button");
      const info = document.createElement("span");
      const next = document.createElement("button");
      const view = document.createElement("button");
      prev.type = next.type = view.type = "button";
      prev.textContent = "‹ Previous";
      next.textContent = "Next ›";
      bar.append(prev, info, next, view);
      const scroller = table.closest(".bl-table-wrap, .table-wrap") || table;
      scroller.after(bar);
      const draw = (scroll: boolean) => {
        // Rows are read each time, so a sorted table pages in its new order.
        Array.from(body.rows).forEach((r, i) => { r.style.display = all || Math.floor(i / PER) === page ? "" : "none"; });
        const from = page * PER + 1;
        const to = Math.min(count, (page + 1) * PER);
        info.textContent = all ? `All ${count}` : `${from}–${to} of ${count}`;
        prev.hidden = next.hidden = all;
        prev.disabled = page === 0;
        next.disabled = page === pages - 1;
        view.textContent = all ? "Show 25 a page" : "View all";
        if (scroll) table.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      prev.onclick = () => { if (page > 0) { page--; draw(true); } };
      next.onclick = () => { if (page < pages - 1) { page++; draw(true); } };
      view.onclick = () => { all = !all; page = 0; draw(!all); };
      const onSorted = () => { page = 0; draw(false); };
      table.addEventListener("bl-sorted", onSorted);
      draw(false);
      cleanups.push(() => { bar.remove(); table.removeEventListener("bl-sorted", onSorted); Array.from(body.rows).forEach((r) => (r.style.display = "")); delete table.dataset.paged; });
    });
    return () => cleanups.reverse().forEach((f) => f());
  }, []);
  return null;
}
