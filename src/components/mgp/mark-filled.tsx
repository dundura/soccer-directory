"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";

/** Owner-only "Mark as filled" / "Reopen" control on a listing page. */
/** labels: player posts use "Hide listing" / "Show listing" (same filled flag: hidden = off the board). */
export function MarkFilledButton({ ownerId, kind, id, slug, filled, labels, confirmText }: { ownerId: string | null; kind: "opportunity" | "post"; id: string; slug: string; filled: boolean; labels?: [string, string]; confirmText?: string }) {
  const { data: session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  if (!session?.user?.id || (session.user.id !== ownerId && !isAdmin)) return null;
  async function toggle() {
    if (!filled && confirmText && !window.confirm(confirmText)) return;
    setBusy(true); setError("");
    const res = await fetch("/api/guest-play/filled", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id, slug, filled: !filled }) });
    if (res.ok) { window.location.reload(); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not update the listing.");
    setBusy(false);
  }
  return (
    <div className="text-right">
      <button type="button" onClick={toggle} disabled={busy}
        className="rounded-lg border-2 border-white/70 px-3.5 py-1.5 text-sm font-bold text-white hover:bg-white hover:text-primary transition-colors disabled:opacity-60">
        {busy ? "Saving..." : filled ? (labels?.[1] || "Reopen listing") : (labels?.[0] || "Mark as filled")}
      </button>
      {error && <p className="mt-1 text-xs text-white/90">{error}</p>}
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
  const [busy, setBusy] = useState(false);
  if (!session?.user?.id || session.user.id !== ownerId) return null;
  async function del() {
    if (!window.confirm("Delete your account? This removes your account and all your listings for good. It can't be undone.")) return;
    setBusy(true);
    const r = await fetch("/api/user/profile", { method: "DELETE" });
    if (r.ok) { const { signOut } = await import("next-auth/react"); await signOut({ callbackUrl: "/" }); return; }
    setBusy(false); window.alert("Could not delete the account. Please try again.");
  }
  return <button type="button" onClick={del} disabled={busy} className="text-[15px] font-bold text-muted hover:text-accent">{busy ? "Deleting..." : "Delete account"}</button>;
}
