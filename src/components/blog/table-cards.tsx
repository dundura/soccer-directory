"use client";

import { useEffect } from "react";
import "./table-cards.css";

// Tables as cards (Neil 2026-12-24: "all tables need to have pills so that the user doesn't have to
// scroll for mobile", then "table cut off on right"). On screens up to 640px, and at any width where a
// table would be wider than its column, every data table in an article shows each row as a card: the name column is the card title (with its logo, if any) and every other cell is a small
// rounded pill with its column name ("Type Holiday tournament", "Mesa, AZ", "U7-U19"). A table that fits
// keeps the normal table (7+ columns get a tighter font and padding first, data-wide). This only tags the cells (data-label from the header, data-card for the role);
// table-cards.css does the layout, so the TablePager search/sort/paging keeps working on the rows.
// Opt out per table with <table data-no-cards>.

const RANK_HEAD = /^(#|no\.?|pos\.?|number)$|rank|place/i;
// Columns whose values explain themselves: the pill shows the value only.
const NO_LABEL = /^(where|location|city|state|country|month|when|dates?|ages?|age groups?)$/i;
const EMPTY = /^[\s\-–—]*$/;
const LONG = 70; // characters: longer cells become a full-width line of text, not a pill

const text = (el: Element) => (el.textContent || "").replace(/\s+/g, " ").trim();

export function cardify(table: HTMLTableElement): () => void {
  if (table.hasAttribute("data-no-cards") || table.dataset.cards || table.getAttribute("role") === "presentation") return () => {};
  if (table.parentElement?.closest("table")) return () => {};
  const rows = Array.from(table.rows);
  if (!rows.length) return () => {};

  // Header row: the last <thead> row, else a first body row made of <th> cells.
  let headRow: HTMLTableRowElement | undefined = table.tHead?.rows[table.tHead.rows.length - 1];
  const first = table.tBodies[0]?.rows[0];
  let headInBody = false;
  if (!headRow && first && first.cells.length > 1 && Array.from(first.cells).every((c) => c.tagName === "TH")) {
    headRow = first;
    headInBody = true;
  }
  const labels: string[] = [];
  if (headRow) {
    let col = 0;
    Array.from(headRow.cells).forEach((c) => {
      for (let k = 0; k < (c.colSpan || 1); k++) labels[col++] = text(c);
    });
  }

  const body = Array.from(table.tBodies).flatMap((b) => Array.from(b.rows)).filter((r) => r !== headRow);
  const cols = Math.max(labels.length, ...body.map((r) => r.cells.length));
  if (cols < 2 || !body.length) return () => {};

  // A rank / number first column ("Rank", "#", "Number") turns into a navy badge before the title.
  const firstCells = body.map((r) => r.cells[0]).filter(Boolean);
  const shortNums = firstCells.filter((c) => { const t = text(c); return t.length <= 8 && /\d/.test(t); }).length;
  const rankCol = RANK_HEAD.test(labels[0] || "") && shortNums >= firstCells.length * 0.8 && cols > 2;
  const titleCol = rankCol ? 1 : 0;

  const touched: [HTMLElement, string][] = [];
  const set = (el: HTMLElement, k: string, v: string) => { if (!el.hasAttribute(k)) { el.setAttribute(k, v); touched.push([el, k]); } };

  table.dataset.cards = "1";
  if (cols >= 7) set(table, "data-wide", "");
  if (headInBody && headRow) set(headRow, "data-card", "head");
  body.forEach((r) => {
    const cells = Array.from(r.cells);
    // A row with one cell across the table is a section heading.
    if (cells.length === 1 && (cells[0].colSpan || 1) >= cols - 1) { set(r, "data-card", "sect"); return; }
    let col = 0;
    cells.forEach((c) => {
      const i = col;
      col += c.colSpan || 1;
      const t = text(c);
      const label = labels[i] || "";
      if (label) set(c, "data-label", label);
      if (EMPTY.test(t) && !c.querySelector("img,svg,iframe,video")) set(c, "data-card", "empty");
      else if (i === titleCol) set(c, "data-card", "title");
      else if (rankCol && i === 0) set(c, "data-card", "rank");
      else if (t.length > LONG) set(c, "data-card", "text");
      if (!label || NO_LABEL.test(label)) set(c, "data-card-nolabel", "");
    });
  });

  // Card view on phones, and at any width where the table would be cut off (wider than its column).
  const box = (table.closest(".bl-table, .bl-table-wrap, .table-wrap") as HTMLElement | null) || table.parentElement!;
  const phone = window.matchMedia("(max-width: 640px)");
  let lastW = -1;
  const fit = (force = false) => {
    const w = box.clientWidth;
    if (w === lastW && !force) return;
    lastW = w;
    table.removeAttribute("data-cardview");
    const over = !phone.matches && table.getBoundingClientRect().width > w + 1;
    if (phone.matches || over) table.setAttribute("data-cardview", "");
  };
  const onPhone = () => fit(true);
  fit(true);
  document.fonts?.ready.then(() => fit(true));
  const ro = new ResizeObserver(() => requestAnimationFrame(() => fit()));
  ro.observe(box);
  phone.addEventListener("change", onPhone);

  return () => {
    ro.disconnect();
    phone.removeEventListener("change", onPhone);
    table.removeAttribute("data-cardview");
    touched.forEach(([el, k]) => el.removeAttribute(k));
    delete table.dataset.cards;
  };
}

// A name cell that starts with a logo (img or initials badge): logo and name side by side, so a name
// that wraps stays to the right of the logo instead of running under it (Neil 2026-12-24).
export function logoNames(table: HTMLTableElement): () => void {
  const made: HTMLSpanElement[] = [];
  Array.from(table.querySelectorAll<HTMLTableCellElement>(":scope > * > tr > td, :scope > * > tr > th")).forEach((c) => {
    const logo = c.firstElementChild;
    if (!logo || !(logo.matches("img") || logo.matches(".tm-ini, .bl-crest")) || c.querySelector(":scope > .bl-logoname")) return;
    if ((c.firstChild as Text | null)?.nodeType === 3 && c.firstChild?.textContent?.trim()) return; // text before the logo
    if (!text(c)) return; // logo only
    const wrap = document.createElement("span");
    wrap.className = "bl-logoname";
    const name = document.createElement("span");
    const rest = Array.from(c.childNodes).filter((n) => n !== logo);
    name.append(...rest);
    wrap.append(logo, name);
    c.append(wrap);
    made.push(wrap);
  });
  return () => made.forEach((w) => { const c = w.parentElement; const [logo, name] = Array.from(w.children); if (c) { c.append(logo, ...Array.from(name.childNodes)); w.remove(); } });
}

/** Mount once per page. `selector` picks the tables (default: every table in a blog article). */
export function TableCards({ selector = ".bl-story table" }: { selector?: string }) {
  useEffect(() => {
    const tables = Array.from(document.querySelectorAll<HTMLTableElement>(selector));
    const cleanups = [...tables.map(logoNames), ...tables.map(cardify)];
    return () => cleanups.reverse().forEach((f) => f());
  }, [selector]);
  return null;
}
