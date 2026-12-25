"use client";
// Top soccer clubs page: state sections are <details>, closed in the HTML so phones get a short page.
// On wider screens they all open; a link to #state or #state-region opens that state and scrolls to it (phones too).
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
      // Again after layout settles (fonts, crests, the header): arriving from a link such as #north-carolina on a
      // phone lands on the state, opened.
      const to = () => el.scrollIntoView({ block: "start" });
      requestAnimationFrame(to);
      window.setTimeout(to, 350);
      if (document.readyState !== "complete") window.addEventListener("load", () => window.setTimeout(to, 50), { once: true });
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  return null;
}
