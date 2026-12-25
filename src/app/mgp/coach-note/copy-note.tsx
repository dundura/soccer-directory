"use client";

// The coach note (and the college coach email): an editable box and a copy button. Nothing is sent from here.
import { useRef, useState } from "react";

export const COACH_NOTE = "Hi Coach [Name], my name is [Parent] and my player is [Player], a [birth year] [position] who plays for [current team]. We'd love for you to see [him/her/them] play. Our next games are [dates/location]. Thank you, [Parent] [phone]";

export const COLLEGE_COACH_EMAIL = "Subject: [Player], [grad year] [position], [club team]\n\nHi Coach [Name], my name is [Player], a [grad year] [position] from [city, state]. I play for [club team] and have a [GPA] GPA. Here is my highlight video: [link]. I'd love for you to see me play. My next games are [dates/location]. Thank you, [Player] [email] [phone]";

export function CopyNote({ text = COACH_NOTE, label = "Your note.", button = "Copy note", rows = 7 }: { text?: string; label?: string; button?: string; rows?: number }) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState("");

  async function copy() {
    const value = box.current?.value || text;
    box.current?.select();
    try { await navigator.clipboard.writeText(value); setStatus("Copied."); }
    catch { setStatus("Select the text and copy it on your device."); }
  }

  return (
    <div>
      <label htmlFor="coach-note" className="block font-bold mb-2">{label}</label>
      <textarea id="coach-note" ref={box} defaultValue={text} rows={rows}
        className="w-full border border-[#bfcddd] rounded-lg p-3 mb-4 block text-[#0f3154] bg-white" />
      <button type="button" className="mg-btn mg-primary" onClick={copy}>{button}</button>
      <span role="status" className="ml-3 text-[#52667b]">{status}</span>
    </div>
  );
}
