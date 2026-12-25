"use client";
// Long owner text (About the club/team) starts collapsed to a few lines; "Read more" opens it.
// The button (and the fade) only appear when the text is actually longer than the collapsed height,
// so a short About is never faded out (2026-12-25).
import { useEffect, useRef, useState, type ReactNode } from "react";

export function ReadMore({ children, lines = 8 }: { children: ReactNode; lines?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  const max = `${lines * 1.6}em`;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const check = () => setLong(el.scrollHeight > el.clientHeight + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="sp-readmore">
      <div
        ref={box}
        className={!open && long ? "sp-readmore-closed" : ""}
        style={open ? undefined : { maxHeight: max, overflow: "hidden" }}
      >
        {children}
      </div>
      {(long || open) && (
        <button type="button" className="sp-readmore-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
