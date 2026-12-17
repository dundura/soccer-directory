"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function useShareUrl(path: string) {
  const [url, setUrl] = useState(path);
  useEffect(() => setUrl(window.location.origin + path), [path]);
  return url;
}

const linkCls = "inline-flex items-center justify-center rounded-lg border-2 border-gray-200 bg-white px-4 py-2.5 text-[15px] font-bold text-primary hover:border-primary transition-colors";

/** Copy link + Facebook, WhatsApp, text message and email share links. */
export function ShareOptions({ path, title }: { path: string; title: string }) {
  const url = useShareUrl(path);
  const [copied, setCopied] = useState(false);
  const text = `${title} ${url}`;
  async function copy() {
    try { await navigator.clipboard.writeText(url); } catch {
      const t = document.createElement("textarea"); t.value = url; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }
  return (
    <div className="flex flex-wrap gap-2.5">
      <button type="button" onClick={copy} className={linkCls} aria-live="polite">{copied ? "Link copied" : "Copy link"}</button>
      <a className={linkCls} target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}>Facebook</a>
      <a className={linkCls} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>WhatsApp</a>
      <a className={linkCls} href={`sms:?&body=${encodeURIComponent(text)}`}>Text message</a>
      <a className={linkCls} href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`}>Email</a>
    </div>
  );
}

/** Small "Share" button for the listing header; opens the share options. */
export function ShareButton({ path, title, tone = "light" }: { path: string; title: string; tone?: "light" | "dark" }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 text-[15px] font-bold hover:underline ${tone === "light" ? "text-white/80 hover:text-white" : "text-primary"}`}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2}><path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5M4 11v5h12v-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Share
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-[min(92vw,360px)] rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
          <p className="mb-3 text-[15px] font-bold text-primary">Share this listing</p>
          <ShareOptions path={path} title={title} />
        </div>
      )}
    </div>
  );
}

/** Shown once after publishing (?published=1). */
export function ListingLivePanel({ path, title }: { path: string; title: string }) {
  const params = useSearchParams();
  const [hidden, setHidden] = useState(false);
  if (params.get("published") !== "1" || hidden) return null;
  return (
    <section aria-labelledby="live-heading" className="mb-6 rounded-xl border-2 border-green-600/30 bg-green-50 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="live-heading" className="text-xl sm:text-2xl font-bold text-primary">Your listing is live</h2>
        <button type="button" onClick={() => setHidden(true)} className="text-sm font-bold text-muted hover:text-primary">Close</button>
      </div>
      <p className="mt-1 mb-4 text-[16px] text-primary">Share it so the right families and coaches see it.</p>
      <ShareOptions path={path} title={title} />
    </section>
  );
}
