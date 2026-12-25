"use client";
// Top soccer clubs page: state sections are <details>, closed in the HTML so phones get a short page.
// On wider screens they all open; a link to #state or #state-region opens that state and scrolls to it.
import { useEffect } from "react";

export function TopClubsOpener() {
  useEffect(() => {
    const all = () => Array.from(document.querySelectorAll<HTMLDetailsElement>("details.tc-state"));
    if (window.matchMedia("(min-width: 768px)").matches) for (const d of all()) d.open = true;
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      const box = el?.closest("details.tc-state") as HTMLDetailsElement | null;
      if (!el || !box) return;
      if (!box.open) box.open = true;
      requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  return null;
}
