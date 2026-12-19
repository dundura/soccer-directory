"use client";

// Saved listings (design: "Saved records stay in the browser"). Stored in localStorage only;
// nothing is sent to the server. Shown on /saved (noindex).
import { useSyncExternalStore } from "react";
import { Icon } from "./icon";

export type SavedItem = { href: string; name: string; kind?: string; place?: string; image?: string | null };

const KEY = "snm:saved.v1";
const EVENT = "snm-saved-change";
let cache: SavedItem[] | null = null;

function read(): SavedItem[] {
  if (cache) return cache;
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    cache = Array.isArray(list) ? list.filter((x) => x && typeof x.href === "string" && typeof x.name === "string") : [];
  } catch {
    cache = [];
  }
  return cache!;
}
const EMPTY: SavedItem[] = [];
function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; cb(); } };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", onStorage); };
}
function write(list: SavedItem[]) {
  cache = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* keeps working for this visit */ }
  window.dispatchEvent(new Event(EVENT));
}

export function useSaved(): SavedItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleSaved(item: SavedItem) {
  const list = read();
  write(list.some((x) => x.href === item.href) ? list.filter((x) => x.href !== item.href) : [item, ...list]);
}

export function SaveButton({ item, withText = false, className = "" }: { item: SavedItem; withText?: boolean; className?: string }) {
  const saved = useSaved().some((x) => x.href === item.href);
  return (
    <button
      type="button"
      className={`sn-save ${withText ? "sn-withtext" : ""} ${className}`}
      aria-pressed={saved}
      aria-label={`${saved ? "Unsave" : "Save"} ${item.name}`}
      title={saved ? "Remove from saved" : "Save listing"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSaved(item); }}
    >
      <Icon name="bookmark" size={20} />
      {withText && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}

export function SavedDot() {
  const n = useSaved().length;
  return n ? <i aria-hidden="true" /> : null;
}
