"use client";

import { useEffect } from "react";

// Contents links: after the browser jumps to a section (click, or Back/Forward through the
// history it keeps), move keyboard focus to that heading so screen readers and Tab follow.
export function TocFocus() {
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (el && el.closest(".bl-story")) el.focus({ preventScroll: true });
    };
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  return null;
}
