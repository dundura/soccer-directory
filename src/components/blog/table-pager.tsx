"use client";

import { useEffect } from "react";

// Long tables in an article (e.g. the ECNL club rankings, 121+ rows): show 25 rows a page with
// Previous / Next and "View all". Every row stays in the HTML for search engines; only the view changes.
// Tables marked <table data-sortable> also get sortable column headers (Neil 2026-12-24, world
// academies ranking): click a header to sort by it, click again to flip. Sorting goes back to page 1.
// Tables marked <table data-searchable="placeholder"> also get a search box above them (college soccer
// D1 programs list, 350 rows): rows that don't contain every typed word are hidden, and the pager pages
// over the matching rows only.
// Tables marked <table data-filter="..."> get a type-to-filter box (Girls Academy clubs, independent MLS
// NEXT clubs): non-matching rows are hidden and paging counts only the rest.
const PER = 25;

// Optional (HBCU soccer, Neil 2026-12-24): data-search-label adds a visible label, data-search-placeholder
// sets the hint, data-chips="NCAA D1|SWAC" adds one-tap chips that fill the box, and a row's
// data-search adds extra words (e.g. the full state name next to "TX").
const foldText = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\u2019']/g, "");

function makeSearchable(table: HTMLTableElement): () => void {
  const body = table.tBodies[0];
  if (!body || table.dataset.searching) return () => {};
  table.dataset.searching = "1";
  const wrap = document.createElement("div");
  wrap.className = "bl-tsearch";
  const input = document.createElement("input");
  input.type = "search";
  input.autocomplete = "off";
  input.placeholder = table.dataset.searchPlaceholder || table.dataset.searchable || "Search this table";
  if (table.dataset.searchLabel) {
    const label = document.createElement("label");
    label.htmlFor = input.id = `bl-ts-${Math.random().toString(36).slice(2, 8)}`;
    label.textContent = table.dataset.searchLabel;
    wrap.append(label);
  } else input.setAttribute("aria-label", input.placeholder);
  const count = document.createElement("span");
  count.className = "bl-tcount";
  count.setAttribute("aria-live", "polite");
  wrap.append(input, count);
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
        input.value = foldText(input.value).trim() === foldText(c) ? "" : c;
        run();
        input.focus();
      };
      chipBtns.push(b);
      row.append(b);
    }
    wrap.append(row);
  }
  const scroller = table.closest(".bl-table-wrap, .table-wrap") || table;
  scroller.before(wrap);
  const paged = () => table.dataset.paged === "1";
  const texts = new Map(Array.from(body.rows).map((r) => [r, foldText(`${r.textContent || ""} ${r.dataset.search || ""}`)]));
  function run() {
    const q = foldText(input.value);
    const words = q.split(/\s+/).filter(Boolean);
    chipBtns.forEach((b) => b.setAttribute("aria-pressed", String(!!words.length && foldText(b.textContent || "") === words.join(" "))));
    let n = 0;
    Array.from(body.rows).forEach((r) => {
      const text = texts.get(r) ?? foldText(r.textContent || "");
      const hit = words.every((w) => text.includes(w));
      if (hit) { delete r.dataset.miss; n++; } else r.dataset.miss = "1";
      if (!paged()) r.style.display = hit ? "" : "none";
    });
    count.textContent = words.length ? (n ? `${n} match${n === 1 ? "" : "es"}` : "No matches") : "";
    table.dispatchEvent(new CustomEvent("bl-filtered"));
  }
  input.oninput = run;
  return () => {
    wrap.remove();
    Array.from(body.rows).forEach((r) => { delete r.dataset.miss; r.style.display = ""; });
    delete table.dataset.searching;
  };
}

// Tables marked <table data-filter="..."> get a type-to-filter box (Girls Academy clubs, independent MLS
// NEXT clubs): non-matching rows are hidden and paging counts only the rest.
const PER = 25;

function makeSearchable(table: HTMLTableElement): () => void {
  const body = table.tBodies[0];
  if (!body || table.dataset.searching) return () => {};
  table.dataset.searching = "1";
  const wrap = document.createElement("div");
  wrap.className = "bl-tsearch";
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = table.dataset.searchable || "Search this table";
  input.setAttribute("aria-label", input.placeholder);
  const count = document.createElement("span");
  count.setAttribute("aria-live", "polite");
  wrap.append(input, count);
  const scroller = table.closest(".bl-table-wrap, .table-wrap") || table;
  scroller.before(wrap);
  const paged = () => table.dataset.paged === "1";
  input.oninput = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    Array.from(body.rows).forEach((r) => {
      const text = (r.textContent || "").toLowerCase();
      const hit = words.every((w) => text.includes(w));
      if (hit) { delete r.dataset.miss; n++; } else r.dataset.miss = "1";
      if (!paged()) r.style.display = hit ? "" : "none";
    });
    count.textContent = words.length ? (n ? `${n} match${n === 1 ? "" : "es"}` : "No matches") : "";
    table.dispatchEvent(new CustomEvent("bl-filtered"));
  };
  return () => {
    wrap.remove();
    Array.from(body.rows).forEach((r) => { delete r.dataset.miss; r.style.display = ""; });
    delete table.dataset.searching;
  };
}

// Tables marked <table data-filter="Filter clubs"> also get a type-to-filter box above them (Neil
// 2026-12-24, Girls Academy clubs): rows that don't match the text are hidden and paging counts only
// the matching rows.
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function makeFilter(table: HTMLTableElement): () => void {
  const body = table.tBodies[0];
  if (!body || table.dataset.filtering) return () => {};
  table.dataset.filtering = "1";
  const box = document.createElement("div");
  box.className = "bl-filter";
  const label = document.createElement("label");
  const input = document.createElement("input");
  const note = document.createElement("span");
  input.type = "search";
  input.placeholder = table.dataset.filter || "Filter rows";
  input.setAttribute("aria-label", table.dataset.filter || "Filter rows");
  input.autocomplete = "off";
  note.setAttribute("aria-live", "polite");
  label.append(input);
  box.append(label, note);
  const scroller = table.closest(".bl-table-wrap, .table-wrap") || table;
  scroller.before(box);
  input.oninput = () => {
    const q = fold(input.value.trim());
    let n = 0;
    Array.from(body.rows).forEach((r) => {
      const hit = !q || fold(`${r.textContent || ""} ${r.dataset.q || ""}`).includes(q);
      if (hit) { delete r.dataset.out; n++; } else r.dataset.out = "1";
    });
    note.textContent = q ? `${n} match${n === 1 ? "" : "es"}` : "";
    table.dispatchEvent(new Event("bl-sorted"));
    if (!table.dataset.paged) Array.from(body.rows).forEach((r) => { r.style.display = r.dataset.out ? "none" : ""; });
  };
  return () => { box.remove(); Array.from(body.rows).forEach((r) => { delete r.dataset.out; r.style.display = ""; }); delete table.dataset.filtering; };
}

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

// Tables marked data-tools (the youth tournaments list, Neil 2026-12-24) also get a search box above
// them and sortable column headers; paging then runs over the matching rows.
const cellText = (r: HTMLTableRowElement, i: number) => (r.cells[i]?.getAttribute("data-v") ?? r.cells[i]?.textContent ?? "").trim();
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function TablePager() {
  useEffect(() => {
    const cleanups: (() => void)[] = [];
    document.querySelectorAll<HTMLTableElement>(".bl-story table[data-sortable]").forEach((t) => cleanups.push(makeSortable(t)));
    document.querySelectorAll<HTMLTableElement>(".bl-story table[data-searchable]").forEach((t) => cleanups.push(makeSearchable(t)));
    document.querySelectorAll<HTMLTableElement>(".bl-story table[data-filter]").forEach((t) => cleanups.push(makeFilter(t)));
    document.querySelectorAll<HTMLTableElement>(".bl-story table").forEach((table) => {
      const body = table.tBodies[0];
      const all0 = body ? Array.from(body.rows) : [];
      const tools = table.hasAttribute("data-tools");
      if ((!tools && all0.length <= PER) || table.dataset.paged) return;
      table.dataset.paged = "1";
      let rows = all0; // current order, filtered
      let page = 0;
      let all = false;
      const scroller = table.closest(".bl-table-wrap, .table-wrap, .bl-table") || table;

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
      scroller.after(bar);

      let toolbar: HTMLDivElement | null = null;
      let none: HTMLParagraphElement | null = null;
      let order = all0.slice();
      let query = "";
      const texts = new Map(all0.map((r) => [r, norm(`${r.textContent || ""} ${r.dataset.s || ""}`)]));
      const heads = tools ? Array.from(table.tHead?.rows[0]?.cells ?? []) : [];

      const draw = (scroll: boolean) => {
        // Rows hidden by a data-searchable box (data-miss) or a data-filter box (data-out) are skipped.
        const live = rows.filter((r) => !r.dataset.miss && !r.dataset.out);
        const pages = Math.max(1, Math.ceil(live.length / PER));
        if (page > pages - 1) page = pages - 1;
        const visible = new Set(live.filter((_, i) => all || Math.floor(i / PER) === page));
        all0.forEach((r) => { r.style.display = visible.has(r) ? "" : "none"; });
        const from = live.length ? page * PER + 1 : 0;
        const to = Math.min(live.length, (page + 1) * PER);
        info.textContent = all ? `All ${live.length}` : `${from}–${to} of ${live.length}`;
        prev.hidden = next.hidden = all;
        prev.disabled = page === 0;
        next.disabled = page >= pages - 1;
        view.textContent = all ? "Show 25 a page" : "View all";
        bar.hidden = live.length <= PER;
        if (none) none.hidden = rows.length > 0;
        if (scroll) (toolbar || table).scrollIntoView({ behavior: "smooth", block: "start" });
      };
      const refilter = () => {
        const words = norm(query).split(/\s+/).filter(Boolean);
        rows = order.filter((r) => words.every((w) => texts.get(r)!.includes(w)));
        page = 0;
        draw(false);
      };

      if (tools && body) {
        toolbar = document.createElement("div");
        toolbar.className = "bl-tt";
        const input = document.createElement("input");
        input.type = "search";
        input.placeholder = "Search by name, city, state, country or month";
        input.setAttribute("aria-label", "Search the table");
        const count = document.createElement("span");
        count.setAttribute("aria-live", "polite");
        toolbar.append(input, count);
        scroller.before(toolbar);
        none = document.createElement("p");
        none.className = "bl-tt-none";
        none.textContent = "No tournament matches. Try a state, a city or a month.";
        none.hidden = true;
        scroller.after(none);
        input.addEventListener("input", () => { query = input.value; refilter(); count.textContent = query ? `${rows.length} found` : ""; });

        heads.forEach((th, i) => {
          if (th.hasAttribute("data-nosort")) return;
          th.setAttribute("data-sort", "");
          th.setAttribute("aria-sort", "none");
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "bl-sort"; // same look as the data-sortable headers
          btn.append(...Array.from(th.childNodes));
          const arrow = document.createElement("span");
          arrow.setAttribute("aria-hidden", "true");
          btn.append(arrow);
          th.append(btn);
          btn.addEventListener("click", () => {
            const dir = th.getAttribute("data-sort") === "asc" ? "desc" : "asc";
            heads.forEach((h) => { if (h.hasAttribute("data-sort")) { h.setAttribute("data-sort", ""); h.setAttribute("aria-sort", "none"); } });
            th.setAttribute("data-sort", dir);
            th.setAttribute("aria-sort", dir === "asc" ? "ascending" : "descending");
            const k = dir === "asc" ? 1 : -1;
            order = all0.slice().sort((a, b) => {
              const x = cellText(a, i), y = cellText(b, i);
              if (!x && y) return 1; // blanks last either way
              if (x && !y) return -1;
              return k * x.localeCompare(y, undefined, { numeric: true, sensitivity: "base" });
            });
            order.forEach((r) => body.append(r));
            refilter();
          });
        });
      }

      prev.onclick = () => { if (page > 0) { page--; draw(true); } };
      next.onclick = () => { if (!next.disabled) { page++; draw(true); } };
      view.onclick = () => { all = !all; page = 0; draw(!all); };
      // data-sortable tables reorder the rows themselves; page over the new order.
      const onSorted = () => { order = Array.from(body.rows); refilter(); };
      table.addEventListener("bl-sorted", onSorted);
      table.addEventListener("bl-filtered", onSorted);
      draw(false);
      cleanups.push(() => {
        bar.remove();
        table.removeEventListener("bl-sorted", onSorted);
        table.removeEventListener("bl-filtered", onSorted);
        toolbar?.remove();
        none?.remove();
        all0.forEach((r) => { r.style.display = ""; if (tools) body?.append(r); });
        heads.forEach((th) => {
          const b = th.querySelector(":scope > button");
          if (b) { b.querySelector(":scope > span[aria-hidden]")?.remove(); th.append(...Array.from(b.childNodes)); b.remove(); }
          th.removeAttribute("data-sort");
          th.removeAttribute("aria-sort");
        });
        delete table.dataset.paged;
      });
    });
    return () => cleanups.reverse().forEach((f) => f());
  }, []);
  return null;
}
