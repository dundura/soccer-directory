"use client";

// "Get a message for the coach": an editable note the parent copies into a coach's
// contact form. Nothing is sent from here.
import { useRef, useState } from "react";
import { Icon } from "./icon";

const NOTE = "Hi Coach, my child is interested in your team. Could we join a practice before signing up? I’d love to know which age groups have space, when you practice and what the season costs. Thank you!";

export function CoachNoteButton() {
  const ref = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState("");

  async function copy() {
    const text = box.current?.value || NOTE;
    box.current?.select();
    try { await navigator.clipboard.writeText(text); setStatus("Copied."); }
    catch { setStatus("Select the text and copy it on your device."); }
  }

  return (
    <>
      <button type="button" className="sn-btn sn-secondary" onClick={() => { setStatus(""); ref.current?.showModal(); }}>
        Get a message for the coach <Icon name="arrow-right" size={18} />
      </button>
      <dialog
        ref={ref}
        aria-labelledby="sn-note-title"
        className="m-auto rounded-2xl p-8 max-w-[min(92vw,510px)] text-primary shadow-2xl backdrop:bg-[#061c35a8]"
        onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      >
        <button type="button" aria-label="Close" className="absolute top-4 right-4 p-1" onClick={() => ref.current?.close()}><Icon name="x" size={23} /></button>
        <h2 id="sn-note-title" className="sn-h pr-6 text-2xl">A message for the coach</h2>
        <p className="text-muted my-3">Edit this note, then copy it into the coach’s contact form.</p>
        <textarea ref={box} defaultValue={NOTE} rows={7} aria-label="Message" className="w-full border border-[#bfcddd] rounded-lg p-3 mb-4 block" />
        <button type="button" className="sn-btn" onClick={copy}><Icon name="share" size={18} /> Copy message</button>
        <span role="status" className="ml-3">{status}</span>
      </dialog>
    </>
  );
}
