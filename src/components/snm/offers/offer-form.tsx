"use client";
// Add or edit a service or product on a club/team profile (Neil 2026-12-19). ?type=&id=&slug= adds
// one; &edit=<id> loads it for editing (with Delete). Used by /service/new and /product/new.
import { Suspense, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { ImageUpload } from "@/components/image-upload";
import { SERVICE_TYPES, PRODUCT_TYPES, OFFER_DIRECTORY, SERVICE_DIRECTORY_LABELS, OFFER_WORDS, isOfferType, type OfferKind } from "@/lib/service-types";

const PATHS: Record<string, string> = { club: "clubs", team: "teams" };
const field = "w-full px-4 py-3 rounded-xl border border-border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-accent/30";
const label = "block text-sm font-semibold text-primary mb-2";

export function OfferFormPage({ kind }: { kind: OfferKind }) {
  return <Suspense><OfferForm kind={kind} /></Suspense>;
}

function OfferForm({ kind }: { kind: OfferKind }) {
  const w = OFFER_WORDS[kind];
  const types: readonly string[] = kind === "product" ? PRODUCT_TYPES : SERVICE_TYPES;
  const { data: session, status } = useSession();
  const router = useRouter();
  const sp = useSearchParams();
  const listingType = sp.get("type") || "";
  const listingId = sp.get("id") || "";
  const listingSlug = sp.get("slug") || "";
  const editId = sp.get("edit") || "";
  const back = `/${PATHS[listingType] || "clubs"}/${listingSlug}`;

  const [f, setF] = useState({ serviceType: "", title: "", description: "", price: "", ages: "", area: "", bookUrl: "", contactEmail: "", image: "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((o) => ({ ...o, [k]: e.target.value }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (status === "unauthenticated") router.push("/"); }, [status, router]);
  useEffect(() => {
    if (!editId) return;
    fetch(`/api/listing-services?id=${encodeURIComponent(editId)}`).then((r) => r.json()).then(({ service: s }) => {
      if (s) setF({ serviceType: s.serviceType || "", title: s.title || "", description: s.description || "", price: s.price || "", ages: s.ages || "", area: s.area || "", bookUrl: s.bookUrl || "", contactEmail: s.contactEmail || "", image: s.image || "" });
    }).catch(() => {});
  }, [editId]);

  if (status === "loading") return <div className="max-w-[800px] mx-auto px-6 py-16 text-center text-muted">Loading...</div>;
  if (!session?.user?.id || !PATHS[listingType] || !listingId) {
    return <div className="max-w-[800px] mx-auto px-6 py-16 text-center"><p className="text-muted">Open Add {w.one} from your club or team profile.</p></div>;
  }

  async function send(action: "create" | "update" | "delete") {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/listing-services", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, kind, listingType, listingId, serviceId: editId || undefined, ...f }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j?.error || "Something went wrong. Please try again.");
      router.push(action === "delete" ? `${back}#${kind}s` : `/${w.path}/${j.slug || j.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const need: [string, string][] = [[f.serviceType, `a ${w.one} type`], [f.title.trim(), "a name"], [f.description.trim(), "a description"], [f.price.trim(), "a price (or Contact for price)"]];
    if (kind === "service") need.push([f.area.trim(), "where you offer it"]);
    const missing = need.filter(([v]) => !v).map(([, n]) => n);
    if (missing.length) { setError(`Please add ${missing.join(", ")}.`); return; }
    send(editId ? "update" : "create");
  }

  return (
    <div className="max-w-[800px] mx-auto px-6 py-10">
      <div className="mb-8">
        <a href={back} className="text-sm text-muted hover:text-primary">&larr; Back to profile</a>
        <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold text-primary uppercase tracking-tight mt-3">{editId ? `Edit ${w.one}` : `Add ${w.one}`}</h1>
        <p className="text-sm text-muted mt-2">The {w.one} shows on your profile, on its own page and on the matching directory page.</p>
      </div>
      <form onSubmit={submit} className="space-y-5 bg-white rounded-2xl p-6 md:p-8 border border-border">
        <div>
          <label htmlFor="sv-type" className={label}>{w.title} type *</label>
          <select id="sv-type" value={f.serviceType} onChange={set("serviceType")} className={field}>
            <option value="">Choose a type</option>
            {types.map((t) => <option key={t}>{t}</option>)}
          </select>
          {isOfferType(kind, f.serviceType) && <p className="text-xs text-muted mt-1.5">Also listed on {SERVICE_DIRECTORY_LABELS[OFFER_DIRECTORY[f.serviceType]]}.</p>}
        </div>
        <div>
          <label htmlFor="sv-title" className={label}>{w.title} name *</label>
          <input id="sv-title" value={f.title} onChange={set("title")} placeholder={kind === "product" ? "e.g. The Weak Foot Workbook" : "e.g. 1-on-1 Finishing Sessions"} maxLength={160} className={field} />
        </div>
        <div>
          <label htmlFor="sv-desc" className={label}>Description *</label>
          <textarea id="sv-desc" value={f.description} onChange={set("description")} rows={5} placeholder={kind === "product" ? "What it is, who it is for, what is inside…" : "What players get, how long a session is, who coaches it…"} className={`${field} resize-y`} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="sv-price" className={label}>Price *</label>
            <input id="sv-price" value={f.price} onChange={set("price")} placeholder={kind === "product" ? "e.g. $19.99" : "e.g. $60 / hour"} maxLength={120} className={field} />
          </div>
          <div>
            <label htmlFor="sv-ages" className={label}>Ages</label>
            <input id="sv-ages" value={f.ages} onChange={set("ages")} placeholder="e.g. U8–U14" maxLength={120} className={field} />
          </div>
          <div>
            <label htmlFor="sv-area" className={label}>{kind === "product" ? "Available" : "Where *"}</label>
            <input id="sv-area" value={f.area} onChange={set("area")} placeholder={kind === "product" ? "e.g. Amazon, ships in the US" : "e.g. Bluffton SC or Online"} maxLength={200} className={field} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sv-book" className={label}>{kind === "product" ? "Buy link" : "Booking link"}</label>
            <input id="sv-book" type="url" value={f.bookUrl} onChange={set("bookUrl")} placeholder="https://..." className={field} />
          </div>
          <div>
            <label htmlFor="sv-email" className={label}>Contact email</label>
            <input id="sv-email" type="email" value={f.contactEmail} onChange={set("contactEmail")} placeholder="email@example.com" className={field} />
          </div>
        </div>
        <div>
          <span className={label}>Photo</span>
          <p className="text-xs text-muted -mt-1 mb-2">Optional. Without one, the page uses your profile photo and logo.</p>
          {f.image ? (
            <div className="relative inline-block">
              <img src={f.image} alt={`${w.title} photo`} className="max-h-[200px] rounded-xl object-cover" />
              <button type="button" aria-label="Remove photo" onClick={() => setF((o) => ({ ...o, image: "" }))} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white text-sm">&#x2715;</button>
            </div>
          ) : <ImageUpload onUploaded={(url) => setF((o) => ({ ...o, image: url }))} />}
        </div>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-3 pt-2">
          <button type="submit" disabled={busy} className="px-8 py-3 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover disabled:opacity-50">
            {busy ? "Saving..." : editId ? `Save ${w.one}` : `Add ${w.one}`}
          </button>
          <a href={back} className="px-8 py-3 rounded-xl border border-border font-medium hover:bg-surface text-sm flex items-center">Cancel</a>
          {editId && (
            <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Delete this ${w.one}? This can't be undone.`)) send("delete"); }} className="ml-auto px-5 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50">
              Delete {w.one}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
