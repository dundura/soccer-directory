"use client";
// Sticky toolbar on the pro/rel read-online page: Contents (the book's own contents list), Listen (reads the book
// aloud, skipping citations, "Back to cover" links and the Sources list), and the downloads.
import { useRef } from "react";
import ListenButton from "@/components/listen-button";
import { PROREL_FAQ_PDF, PROREL_PDF, PROREL_SUMMARY_PDF } from "@/lib/prorel-book-paths";

export function ProRelToolbar({ toc }: { toc: { href: string; label: string }[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <div className="prt" data-listen-skip>
      <div className="prt-in">
        <button type="button" className="prt-btn" onClick={() => ref.current?.showModal()}>☰ Contents</button>
        <ListenButton variant="discreet" target=".prb main" />
        <span className="prt-links">
          <a href={PROREL_SUMMARY_PDF}>Summary (PDF)</a>
          <a href={PROREL_FAQ_PDF}>FAQ (PDF)</a>
          <a href={PROREL_PDF} className="prt-dl">Download the ebook</a>
        </span>
      </div>
      <dialog ref={ref} className="prt-toc" aria-label="Contents" onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) ref.current?.close(); }}>
        <div className="prt-toc-h"><strong>Contents.</strong><button type="button" className="prt-btn" onClick={() => ref.current?.close()}>Close ×</button></div>
        {toc.map((t) => <a key={t.href} href={t.href}>{t.label}</a>)}
      </dialog>
    </div>
  );
}
