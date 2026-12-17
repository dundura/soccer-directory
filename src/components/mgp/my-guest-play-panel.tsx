"use client";

import { useEffect, useState } from "react";

type Item = { kind: "opportunity" | "post"; id: string; slug: string; title: string; filled: boolean; href: string };

/** Dashboard: the user's guest-play listings and posts, with View / Edit. Shows a "post your listing" next step if they have none. */
export function MyGuestPlayPanel() {
  const [items, setItems] = useState<Item[] | null>(null);

  async function load() {
    const res = await fetch("/api/guest-play/mine");
    if (!res.ok) { setItems([]); return; }
    const json = await res.json();
    setItems(json.items || []);
  }
  useEffect(() => { load(); }, []);

  if (!items) return null;
  // No listing yet: one clear next step (Neil 2026-12-17).
  if (items.length === 0) return (
    <section className="mb-6 rounded-2xl border-2 border-accent bg-white p-6 text-center">
      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-primary">Next step: post your listing</h2>
      <p className="mt-1 text-[15px] text-muted">Post your player or your team so others can find you.</p>
      <a href="/guest-play/posts/new" className="mt-4 inline-flex rounded-xl bg-accent px-8 py-3 text-[16px] font-bold text-white hover:bg-accent-hover">Post a listing</a>
    </section>
  );
  return (
    <section className="mb-8 rounded-2xl border border-border bg-white p-6">
      <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-primary">Your listings</h2>
      <ul className="mt-4 divide-y divide-border">
        {items.map((it) => (
          <li key={it.kind + it.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <a href={it.href} className="font-bold text-primary hover:text-accent truncate block">{it.title}</a>
              {it.filled && <span className="mt-1 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">Hidden</span>}
            </div>
            {/* No Mark filled here (Neil 2026-12-17): View and Edit only. */}
            <div className="flex shrink-0 gap-2">
              <a href={it.href} className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-primary hover:bg-surface">View</a>
              {it.kind === "post" && <a href={`/guest-play/posts/${it.slug}/edit`} className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-primary hover:bg-surface">Edit</a>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
