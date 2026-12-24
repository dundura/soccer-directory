"use client";

import { useEffect } from "react";

// Long tables in an article (e.g. the ECNL club rankings, 121+ rows): show 25 rows a page with
// Previous / Next and "View all". Every row stays in the HTML for search engines; only the view changes.
const PER = 25;

export function TablePager() {
  useEffect(() => {
    const cleanups: (() => void)[] = [];
    document.querySelectorAll<HTMLTableElement>(".bl-story table").forEach((table) => {
      const body = table.tBodies[0];
      const rows = body ? Array.from(body.rows) : [];
      if (rows.length <= PER || table.dataset.paged) return;
      table.dataset.paged = "1";
      const pages = Math.ceil(rows.length / PER);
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
        rows.forEach((r, i) => { r.style.display = all || Math.floor(i / PER) === page ? "" : "none"; });
        const from = page * PER + 1;
        const to = Math.min(rows.length, (page + 1) * PER);
        info.textContent = all ? `All ${rows.length}` : `${from}–${to} of ${rows.length}`;
        prev.hidden = next.hidden = all;
        prev.disabled = page === 0;
        next.disabled = page === pages - 1;
        view.textContent = all ? "Show 25 a page" : "View all";
        if (scroll) table.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      prev.onclick = () => { if (page > 0) { page--; draw(true); } };
      next.onclick = () => { if (page < pages - 1) { page++; draw(true); } };
      view.onclick = () => { all = !all; page = 0; draw(!all); };
      draw(false);
      cleanups.push(() => { bar.remove(); rows.forEach((r) => (r.style.display = "")); delete table.dataset.paged; });
    });
    return () => cleanups.forEach((f) => f());
  }, []);
  return null;
}
