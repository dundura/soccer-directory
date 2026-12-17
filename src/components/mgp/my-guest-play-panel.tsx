"use client";

import { useEffect, useState } from "react";

type Item = { kind: "opportunity" | "post"; id: string; slug: string; title: string; filled: boolean; href: string };

/** Dashboard: the user's guest-play listings and posts, with Mark filled / Reopen. Renders nothing if they have none. */
export function MyGuestPlayPanel() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [filledAvailable, setFilledAvailable] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/guest-play/mine");
    if (!res.ok) { setItems([]); return; }
    const json = await res.json();
    setItems(json.items || []);
    setFilledAvailable(json.filledAvailable !== false);
  }
  useEffect(() => { load(); }, []);

  async function toggle(item: Item) {
    setBusy(item.id); setError("");
    const res = await fetch("/api/guest-play/filled", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: item.kind, id: item.id, slug: item.slug, filled: !item.filled }) });
    if (!res.ok) setError((await res.json().catch(() => ({}))).error || "Could not update the listing.");
    await load();
    setBusy("");
  }

  if (!items || items.length === 0) return null;
  return (
    <section className="mb-8 rounded-2xl border border-border bg-white p-6">
      <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-primary">Your guest play listings</h2>
      <p className="mt-1 text-sm text-muted">Mark a listing filled when the spot is taken. It comes off the board and its page shows &quot;Filled&quot;.</p>
      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
      <ul className="mt-4 divide-y divide-border">
        {items.map((it) => (
          <li key={it.kind + it.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <a href={it.href} className="font-bold text-primary hover:text-accent truncate block">{it.title}</a>
              {it.filled && <span className="mt-1 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">Filled</span>}
            </div>
            {filledAvailable && (
              <button type="button" onClick={() => toggle(it)} disabled={busy === it.id}
                className="shrink-0 rounded-xl border border-border px-4 py-2 text-sm font-medium text-primary hover:bg-surface disabled:opacity-50">
                {busy === it.id ? "..." : it.filled ? "Reopen" : "Mark filled"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
