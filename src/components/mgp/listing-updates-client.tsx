"use client";

// "Our Posts" owner pieces (Neil 2026-12-26): the section shows for visitors only when there are posts;
// the owner (or an admin) always sees it, with the Add post box and Delete on each post.
import { useState, type ReactNode } from "react";
import { ImageUpload } from "@/components/image-upload";
import { useCanEdit } from "./listing-side";

const MAX = 1000;

export function OurPostsShell({ ownerId, hasPosts, kind, id, children }: { ownerId: string | null | undefined; hasPosts: boolean; kind: "post" | "opportunity"; id: string; children: ReactNode }) {
  const canEdit = useCanEdit(ownerId);
  if (!hasPosts && !canEdit) return null;
  return (
    <section id="our-posts" className="mg-updates scroll-mt-24" aria-labelledby="mg-updates-h">
      <h2 id="mg-updates-h" className="mg-disp">Our Posts</h2>
      {canEdit && <AddPost kind={kind} id={id} />}
      {children}
    </section>
  );
}

function AddPost({ kind, id }: { kind: "post" | "opportunity"; id: string }) {
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function post() {
    if (!text.trim()) return;
    setBusy(true); setError("");
    const res = await fetch("/api/guest-play/updates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id, body: text, image }) });
    if (res.ok) { window.location.reload(); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not save the post.");
    setBusy(false);
  }

  return (
    <div className="mg-upd-add">
      <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX} rows={3} aria-label="Add post" placeholder="Add post" />
      {image ? (
        <div className="mg-upd-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" />
          <button type="button" onClick={() => setImage(null)} disabled={busy}>Remove</button>
        </div>
      ) : photoOpen ? (
        <ImageUpload onUploaded={(url) => { setImage(url); setPhotoOpen(false); }} />
      ) : null}
      <div className="mg-upd-bar">
        {!image && !photoOpen && <button type="button" className="mg-upd-link" onClick={() => setPhotoOpen(true)} disabled={busy}>Add photo</button>}
        <button type="button" className="mg-btn mg-primary" onClick={post} disabled={busy || !text.trim()}>{busy ? "Posting..." : "Post"}</button>
      </div>
      {error && <p role="alert" className="mg-upd-err">{error}</p>}
    </div>
  );
}

export function DeleteUpdateButton({ ownerId, updateId }: { ownerId: string | null | undefined; updateId: string }) {
  const canEdit = useCanEdit(ownerId);
  const [busy, setBusy] = useState(false);
  if (!canEdit) return null;
  async function remove() {
    if (!confirm("Delete this post?")) return;
    setBusy(true);
    const res = await fetch(`/api/guest-play/updates?id=${encodeURIComponent(updateId)}`, { method: "DELETE" });
    if (res.ok) { window.location.reload(); return; }
    alert((await res.json().catch(() => ({}))).error || "Could not delete the post.");
    setBusy(false);
  }
  return <button type="button" className="mg-upd-link" onClick={remove} disabled={busy}>{busy ? "Deleting..." : "Delete"}</button>;
}
