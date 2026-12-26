"use client";

// Owner (or admin) drags the hero photo to fit (Neil 2026-12-26). Visitors just see the saved position.
import { useRef, useState, type PointerEvent } from "react";
import { useCanEdit } from "./listing-side";

const DEFAULT_POS = "60% 30%";
const parse = (p: string) => p.split(" ").map((v) => parseFloat(v)) as [number, number];
const clamp = (n: number) => Math.min(100, Math.max(0, n));

export function HeroPhotoMover({ src, pos, ownerId, kind, id }: { src: string; pos?: string; ownerId: string | null | undefined; kind: "post" | "opportunity"; id: string }) {
  const canEdit = useCanEdit(ownerId);
  const saved = pos || DEFAULT_POS;
  const [cur, setCur] = useState(saved);
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const imgBox = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  function down(e: PointerEvent<HTMLDivElement>) {
    const [px, py] = parse(cur);
    drag.current = { x: e.clientX, y: e.clientY, px, py };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current, box = imgBox.current?.getBoundingClientRect();
    if (!d || !box) return;
    // Dragging the photo right shows more of its left side, so the position goes down.
    const x = clamp(d.px - ((e.clientX - d.x) / box.width) * 100);
    const y = clamp(d.py - ((e.clientY - d.y) / box.height) * 100);
    setCur(`${Math.round(x)}% ${Math.round(y)}%`);
  }
  function up() { drag.current = null; }

  async function save() {
    setBusy(true); setError("");
    const res = await fetch("/api/guest-play/hero-pos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id, pos: cur }) });
    if (res.ok) { setMoving(false); setBusy(false); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not save.");
    setBusy(false);
  }

  return (
    <>
      <div className="mg-thero-img" aria-hidden="true" ref={imgBox}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" fetchPriority="high" decoding="async" style={cur !== DEFAULT_POS ? { objectPosition: cur } : undefined} />
      </div>
      {canEdit && moving && (
        <div className="mg-hmove-pad" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      )}
      {canEdit && (
        <div className="mg-hmove">
          {moving ? (
            <>
              <button type="button" onClick={save} disabled={busy}>{busy ? "Saving..." : "Save"}</button>
              <button type="button" onClick={() => { setCur(saved); setMoving(false); setError(""); }} disabled={busy}>Cancel</button>
            </>
          ) : (
            <button type="button" onClick={() => setMoving(true)}>Move photo</button>
          )}
          {error && <span role="alert">{error}</span>}
        </div>
      )}
    </>
  );
}
