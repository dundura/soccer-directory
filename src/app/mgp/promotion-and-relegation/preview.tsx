"use client";
// "Preview two pages" on the pro/rel ebook page: opens the two sample pages (one-page summary, rec Quick facts).
import { useRef } from "react";
import { PROREL_DIR } from "@/lib/prorel-book-paths";

export function ProRelPreview() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="prl-link" onClick={() => ref.current?.showModal()}>Preview two pages <span aria-hidden="true">→</span></button>
      <dialog ref={ref} className="prl-preview" aria-label="Sample pages" onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
        <button type="button" className="prl-close" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
        <img src={`${PROREL_DIR}/summary.png`} width={750} height={1000} alt="One-page summary: what it means for families." />
        <img src={`${PROREL_DIR}/rec.png`} width={750} height={1000} alt="Quick facts about rec soccer." />
      </dialog>
    </>
  );
}
