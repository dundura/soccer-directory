"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";

/** Owner-only "Mark as filled" / "Reopen" control on a listing page. */
export function MarkFilledButton({ ownerId, kind, id, slug, filled }: { ownerId: string | null; kind: "opportunity" | "post"; id: string; slug: string; filled: boolean }) {
  const { data: session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  if (!session?.user?.id || (session.user.id !== ownerId && !isAdmin)) return null;
  async function toggle() {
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
        {busy ? "Saving..." : filled ? "Reopen listing" : "Mark as filled"}
      </button>
      {error && <p className="mt-1 text-xs text-white/90">{error}</p>}
    </div>
  );
}
