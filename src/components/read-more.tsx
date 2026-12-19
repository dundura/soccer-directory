"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Shows the first few lines of long text with a More / Less button (Neil 2026-12-19: host bios ran on). */
export function ReadMore({ lines = 6, children }: { lines?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setLong(el.scrollHeight > el.clientHeight + 4);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return (
    <>
      <div
        ref={ref}
        style={open ? undefined : { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" }}
      >
        {children}
      </div>
      {(long || open) && (
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((v) => !v); }}
          aria-expanded={open}
          style={{ background: "none", border: "none", padding: "4px 0", margin: "0 0 10px", color: "#DC373E", fontWeight: 700, cursor: "pointer", font: "inherit" }}
        >
          {open ? "Less" : "More"}
        </button>
      )}
    </>
  );
}
