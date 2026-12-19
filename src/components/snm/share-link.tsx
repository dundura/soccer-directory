"use client";

// Share copies the canonical public URL (native share sheet on phones).
import { useState } from "react";
import { Icon } from "./icon";

export function ShareLink({ url, title }: { url: string; title: string }) {
  const [msg, setMsg] = useState("");
  async function share() {
    try {
      if (navigator.share && window.matchMedia("(max-width: 740px)").matches) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      setMsg("Link copied");
    } catch {
      setMsg("");
    }
    setTimeout(() => setMsg(""), 2200);
  }
  return (
    <button type="button" onClick={share} aria-label={`Share ${title}`}>
      <Icon name="share" size={18} /><span>{msg || "Share"}</span>
    </button>
  );
}
