"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";

/** Owner-only "Mark as filled" / "Reopen" control on a listing page. */
/** labels: player posts use "Hide listing" / "Show listing" (same filled flag: hidden = off the board). */
export function MarkFilledButton({ ownerId, kind, id, slug, filled, labels, confirmText }: { ownerId: string | null; kind: "opportunity" | "post"; id: string; slug: string; filled: boolean; labels?: [string, string]; confirmText?: string }) {
  const { data: session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ask, setAsk] = useState(false);
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  if (!session?.user?.id || (session.user.id !== ownerId && !isAdmin)) return null;
  async function toggle() {
    setAsk(false); setBusy(true); setError("");
    const res = await fetch("/api/guest-play/filled", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id, slug, filled: !filled }) });
    if (res.ok) { window.location.reload(); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not update the listing.");
    setBusy(false);
  }
  return (
    <div className="text-right">
      <button type="button" onClick={() => (!filled && confirmText ? setAsk(true) : toggle())} disabled={busy}
        className="rounded-lg border-2 border-white/70 px-3.5 py-1.5 text-sm font-bold text-white hover:bg-white hover:text-primary transition-colors disabled:opacity-60">
        {busy ? "Saving..." : filled ? (labels?.[1] || "Reopen listing") : (labels?.[0] || "Mark as filled")}
      </button>
      {error && <p className="mt-1 text-xs text-white/90">{error}</p>}
      {confirmText && <ConfirmModal open={ask} title={`${labels?.[0] || "Mark as filled"}?`} body={confirmText} confirmLabel={labels?.[0] || "Mark as filled"} onConfirm={toggle} onCancel={() => setAsk(false)} />}
    </div>
  );
}

/** Owner-only "Mark filled" / "Reopen" on one event of a listing with several events. */
export function EventFilledButton({ ownerId, eventId, filled, eventName }: { ownerId: string | null; eventId: string; filled: boolean; eventName: string }) {
  const { data: session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  if (!session?.user?.id || (session.user.id !== ownerId && !isAdmin)) return null;
  async function toggle() {
    setBusy(true); setError("");
    const res = await fetch(`/api/guest-play/events/${encodeURIComponent(eventId)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filled: !filled }) });
    if (res.ok) { window.location.reload(); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not update the event.");
    setBusy(false);
  }
  return (
    <span className="inline-flex flex-col items-start">
      <button type="button" onClick={toggle} disabled={busy} aria-label={`${filled ? "Reopen" : "Mark filled"}: ${eventName}`}
        className="rounded-lg border border-primary/40 px-3 py-1 text-[13px] font-bold text-primary hover:border-accent hover:text-accent disabled:opacity-60">
        {busy ? "Saving..." : filled ? "Reopen" : "Mark filled"}
      </button>
      {error && <span className="mt-1 text-xs text-accent">{error}</span>}
    </span>
  );
}

/** Owner-only "Edit" link on a post page (Neil 2026-12-17). */
export function EditPostLink({ ownerId, slug, dark = false }: { ownerId: string | null; slug: string; dark?: boolean }) {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  if (!session?.user?.id || (session.user.id !== ownerId && !isAdmin)) return null;
  return <a href={`/guest-play/posts/${slug}/edit`} className={`text-[15px] font-bold hover:underline ${dark ? "text-primary" : "text-white/80 hover:text-white"}`}>Edit</a>;
}

/** Owner-only "Delete account" (Neil 2026-12-17): removes the account and all its listings, after a confirm. */
export function DeleteAccountButton({ ownerId }: { ownerId: string | null }) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!session?.user?.id || session.user.id !== ownerId) return null;
  async function del() {
    setBusy(true); setError("");
    const r = await fetch("/api/user/profile", { method: "DELETE" });
    if (r.ok) { const { signOut } = await import("next-auth/react"); await signOut({ callbackUrl: "/" }); return; }
    setBusy(false); setError("Could not delete the account. Please try again.");
  }
  return (<>
    <button type="button" onClick={() => setOpen(true)} className="text-[15px] font-bold text-muted hover:text-accent">Delete account</button>
    <ConfirmModal open={open} danger title="Delete your account?" body="This removes your account and all your listings for good. It can't be undone."
      confirmLabel="Delete account" busy={busy} error={error} onConfirm={del} onCancel={() => { setOpen(false); setError(""); }} />
  </>);
}

/** Styled confirm popup (Neil 2026-12-17), used instead of the browser's confirm box. */
export function ConfirmModal({ open, title, body, confirmLabel, danger = false, busy = false, error, onConfirm, onCancel }: { open: boolean; title: string; body: string; confirmLabel: string; danger?: boolean; busy?: boolean; error?: string; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-[#0F2642]/55 p-4 backdrop-blur-[2px]" onClick={busy ? undefined : onCancel} role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="mgp-confirm-title" onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] overflow-hidden rounded-2xl bg-white text-left shadow-[0_20px_50px_rgba(15,38,66,0.35)]">
        <div className={`h-1.5 ${danger ? "bg-accent" : "bg-primary"}`} />
        <div className="px-6 pt-6 pb-5">
          <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full text-[22px] ${danger ? "bg-red-50 text-accent" : "bg-[#EAF1F8] text-primary"}`} aria-hidden="true">{danger ? "!" : "?"}</div>
          <h2 id="mgp-confirm-title" className="text-[21px] font-extrabold text-primary">{title}</h2>
          <p className="mt-2 text-[16px] leading-relaxed text-muted">{body}</p>
          {error && <p role="alert" className="mt-3 text-[14px] font-semibold text-accent">{error}</p>}
        </div>
        <div className="flex flex-col-reverse gap-2.5 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={busy} className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-[15px] font-bold !text-primary hover:bg-gray-100">Cancel</button>
          <button type="button" onClick={onConfirm} disabled={busy} autoFocus
            className={`rounded-lg px-5 py-2.5 text-[15px] font-bold !text-white disabled:opacity-60 ${danger ? "bg-accent hover:bg-[#b92c32]" : "bg-primary hover:bg-[#0a2440]"}`}>{busy ? "Please wait..." : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
