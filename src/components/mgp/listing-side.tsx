"use client";

// Listing page extras (Neil 2026-12-26): the owner's image above the details side card, the owner's
// website edit in the side card, and the About text at a standard height with More / Less.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { ImageUpload } from "@/components/image-upload";

export const MGP_SIDE_DEFAULT_LOGO = "/myguestplayers-assets/brand/homepage-ring-logo.png";

export function useCanEdit(ownerId: string | null | undefined) {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  return !!session?.user?.id && (session.user.id === ownerId || isAdmin);
}

/** Image above the side card: the owner's own photo, else the MyGuestPlayers branded tile.
 *  Owner (or admin) gets "Add side photo" / "Change side photo" and "Remove". */
/** fallback: the listing's default soccer photo (approved design, Neil 2026-12-26); the small MGP logo sits at its bottom-left. */
export function ListingSideImage({ src, alt, ownerId, kind, id, slug, fallback }: { src?: string; alt: string; ownerId: string | null | undefined; kind: "post" | "opportunity"; id: string; slug: string; fallback?: string }) {
  const canEdit = useCanEdit(ownerId);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(url: string | null) {
    setBusy(true); setError("");
    const res = await fetch("/api/guest-play/side-image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id, slug, url }) });
    if (res.ok) { window.location.reload(); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not save the photo.");
    setBusy(false);
  }

  return (
    <figure className="mg-sideimg">
      {src || fallback ? (
        <div className="mg-sideimg-pic">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src || fallback} alt={src ? alt : ""} decoding="async" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mg-sideimg-logo" src="/myguestplayers-assets/brand/homepage-ring-logo-header.png" alt="MyGuestPlayers" width={717} height={144} decoding="async" />
        </div>
      ) : <div className="mg-sideimg-def">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={MGP_SIDE_DEFAULT_LOGO} alt="MyGuestPlayers" decoding="async" /></div>}
      {canEdit && (
        <figcaption className="mg-sideimg-own">
          {editing ? (
            <>
              <ImageUpload onUploaded={(url) => save(url)} />
              <button type="button" onClick={() => { setEditing(false); setError(""); }} disabled={busy}>Cancel</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setEditing(true)} disabled={busy}>{busy ? "Saving..." : src ? "Change side photo" : "Add side photo"}</button>
              {src && <button type="button" onClick={() => save(null)} disabled={busy}>Remove</button>}
            </>
          )}
          {error && <span role="alert" className="mg-sideimg-err">{error}</span>}
        </figcaption>
      )}
    </figure>
  );
}

/** Owner-only website add / edit in the side card (guest opportunities). Saves through /api/listings/inline. */
export function OwnerWebsiteEdit({ ownerId, listingId, value }: { ownerId: string | null; listingId: string; value?: string }) {
  const canEdit = useCanEdit(ownerId);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!canEdit) return null;
  async function save() {
    setBusy(true); setError("");
    const res = await fetch("/api/listings/inline", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "guest", id: listingId, field: "websiteUrl", value: draft.trim() }) });
    if (res.ok) { window.location.reload(); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not save the website.");
    setBusy(false);
  }
  if (!open) return <button type="button" className="mg-sideedit" onClick={() => setOpen(true)}>{value ? "Edit website" : "Add website"}</button>;
  return (
    <div className="grid gap-1.5">
      <input type="url" inputMode="url" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="www.yourteam.com" maxLength={300} autoFocus
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" aria-label="Website" />
      <div className="flex items-center gap-3 text-sm font-bold">
        <button type="button" onClick={save} disabled={busy} className="text-accent">{busy ? "Saving..." : "Save"}</button>
        <button type="button" onClick={() => { setOpen(false); setDraft(value || ""); setError(""); }} disabled={busy} className="text-muted">Cancel</button>
      </div>
      {error && <span role="alert" className="text-xs text-accent">{error}</span>}
    </div>
  );
}

/** About text at a standard height (about 6 lines) with More / Less; short text shows no button. */
export function ClampText({ children, lines }: { children: ReactNode; lines?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => { if (!open) setLong(el.scrollHeight > el.clientHeight + 2); };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);
  return (
    <div>
      <div ref={ref} className={`mg-clamp ${open ? "mg-clamp-open" : ""}`} style={lines && !open ? { maxHeight: lines * 26 } : undefined}>{children}</div>
      {(long || open) && (
        <button type="button" className="mg-clamp-btn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Less" : "More"}</button>
      )}
    </div>
  );
}
