"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { AGE_GROUPS, GENDERS, US_STATE_NAMES } from "@/lib/guest-community";

const field = "w-full rounded-md border-2 border-gray-200 bg-white px-3 py-2 text-[15px] text-primary focus:outline-none focus:border-primary";
const label = "block text-[13px] font-bold text-primary mb-1";

const STATUS_TEXT: Record<string, string> = {
  confirmed: "Your alerts are confirmed.",
  unsubscribed: "You're unsubscribed. You won't get any more alerts.",
  invalid: "That link didn't work. It may already have been used.",
};

/** Compact multi-select for age groups and birth years: one dropdown with checkboxes. */
function AgesPicker({ ages, setAges }: { ages: string[]; setAges: (a: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const toggle = (a: string) => setAges(ages.includes(a) ? ages.filter((x) => x !== a) : [...ages, a]);
  const summary = ages.length === 0 ? "All ages" : ages.length <= 3 ? ages.join(", ") : `${ages.slice(0, 2).join(", ")} +${ages.length - 2}`;
  const box = (list: readonly string[]) => (
    <div className="grid grid-cols-4 gap-1">
      {list.map((a) => (
        <label key={a} className={`flex items-center justify-center rounded border px-1 py-1 text-[13px] font-bold cursor-pointer ${ages.includes(a) ? "border-primary bg-primary text-white" : "border-gray-200 text-primary hover:border-primary"}`}>
          <input type="checkbox" className="sr-only" checked={ages.includes(a)} onChange={() => toggle(a)} />{a}
        </label>
      ))}
    </div>
  );
  return (
    <div ref={ref} className="relative">
      <button type="button" id="alert-ages" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)} className={`${field} flex items-center justify-between text-left`}>
        <span className="truncate">{summary}</span>
        <svg aria-hidden="true" className="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="currentColor"><path d="M5 7l5 6 5-6H5z" /></svg>
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-[280px] max-w-[85vw] rounded-lg border border-gray-200 bg-white p-2.5 shadow-lg space-y-2">
          <p className="text-[12px] font-bold text-muted">Age groups</p>
          {box(AGE_GROUPS.filter((a) => a.startsWith("U")))}
          <p className="text-[12px] font-bold text-muted">Birth years</p>
          {box(AGE_GROUPS.filter((a) => !a.startsWith("U")))}
          <div className="flex justify-between pt-1">
            <button type="button" className="text-[13px] font-bold text-accent" onClick={() => setAges([])}>Clear (all ages)</button>
            <button type="button" className="text-[13px] font-bold text-primary" onClick={() => setOpen(false)}>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** "Get alerts for new listings near you". Sign-in is optional. One compact card. */
export function AlertSignup({ defaultKind = "both", compact = false, side = false }: { defaultKind?: "team" | "player" | "both"; compact?: boolean; side?: boolean }) {
  const { data: session } = useSession();
  const params = useSearchParams();
  const status = params.get("alerts");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState(defaultKind);
  const [ages, setAges] = useState<string[]>([]);
  const [gender, setGender] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [bannerOpen, setBannerOpen] = useState(false);
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(!compact);
  const [scrollTick, setScrollTick] = useState(0);

  // Links ending in #alerts (e.g. emails) open the form and scroll to it.
  // The box renders after the page loads, so the browser's own jump misses it.
  useEffect(() => {
    const check = () => {
      if (window.location.hash !== "#alerts") return;
      setBannerOpen(true);
      setOpen(true);
      setScrollTick((t) => t + 1);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  useEffect(() => {
    if (!scrollTick) return;
    const go = () => document.getElementById("alerts")?.scrollIntoView({ block: "start" });
    const raf = requestAnimationFrame(go);
    const t1 = setTimeout(go, 300);
    const t2 = setTimeout(go, 1000);
    return () => { cancelAnimationFrame(raf); clearTimeout(t1); clearTimeout(t2); };
  }, [scrollTick]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/guest-play/alerts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email || session?.user?.email || "", kind, ageGroups: ages, gender, state, city, website }),
    });
    setBusy(false);
    if (res.ok) { setDone(true); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not save your sign-up.");
  }

  // Banner first; the form opens on "Set up alerts" (Neil 2026-12-17).
  if (!bannerOpen && !status && side) {
    // Side card version on listing pages: white card, red heading, red button (Neil 2026-12-26).
    return (
      <section id="alerts" className="scroll-mt-24 mt-4 rounded-xl border-2 border-accent bg-white px-4 py-4 text-center">
        <h2 className="mg-alert-h text-[24px] leading-tight text-accent">Get alerts for new listings near you.</h2>
        <button type="button" onClick={() => setBannerOpen(true)} className="mt-3 w-full rounded-lg bg-accent px-6 py-2.5 text-[16px] font-bold text-white hover:bg-accent-hover">Set up alerts</button>
      </section>
    );
  }
  if (!bannerOpen && !status) {
    return (
      <section id="alerts" className="scroll-mt-24 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl bg-primary px-5 py-4 sm:px-6 sm:py-5">
        <h2 className="mg-alert-h text-[24px] sm:text-[28px] leading-tight text-white">Get alerts for new listings near you.</h2>
        <button type="button" onClick={() => setBannerOpen(true)} className="shrink-0 rounded-lg bg-accent px-6 py-2.5 text-[16px] font-bold text-white hover:bg-accent-hover">Set up alerts</button>
      </section>
    );
  }

  return (
    <section id="alerts" aria-labelledby="alerts-heading" className={`scroll-mt-24 rounded-xl px-4 py-3.5 ${side ? "mt-4 border-2 border-accent bg-white" : "border border-gray-200 bg-[#F5F6F8] sm:px-5 sm:py-4"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="alerts-heading" className="mg-alert-h text-[24px] sm:text-[28px] leading-tight text-primary">Get alerts for new listings near you.</h2>
      </div>
      {status && STATUS_TEXT[status] && <p className="mt-1 text-[14px] font-bold text-primary">{STATUS_TEXT[status]}</p>}
      {done ? (
        <p className="mt-2 text-[15px] text-primary" role="status">You&apos;re signed up. Before we send any alerts, we&apos;ll email you a link to confirm.</p>
      ) : !open ? (
        <button type="button" onClick={() => setOpen(true)} className="mt-2 rounded-lg bg-primary px-4 py-2 text-[14px] font-bold text-white hover:bg-primary/90">Set up alerts</button>
      ) : (
        <form onSubmit={submit} className="mt-2.5">
          <div className={side ? "grid grid-cols-1 gap-y-2" : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_1fr] gap-x-3 gap-y-2"}>
            <div>
              <label htmlFor="alert-email" className={label}>Email</label>
              <input id="alert-email" type="email" required={!session?.user?.email} value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder={session?.user?.email || "you@example.com"} className={field} autoComplete="email" />
            </div>
            <div>
              <label htmlFor="alert-kind" className={label}>Listings</label>
              <select id="alert-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={field}>
                <option value="team">Teams needing guest players (for parents)</option>
                <option value="player">Players looking to guest (for coaches)</option>
                <option value="both">Both</option>
              </select>
            </div>
            <div>
              <label htmlFor="alert-state" className={label}>State</label>
              <select id="alert-state" required value={state} onChange={(e) => setState(e.target.value)} className={field}>
                <option value="">Select state</option>
                {US_STATE_NAMES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="alert-city" className={label}>City (optional)</label>
              <input id="alert-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} className={field} placeholder="Whole state" />
            </div>
            <div className="grid grid-cols-2 gap-x-3">
              <div>
                <label htmlFor="alert-gender" className={label}>Gender</label>
                <select id="alert-gender" value={gender} onChange={(e) => setGender(e.target.value)} className={field}>
                  <option value="">Any</option>
                  {GENDERS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="alert-ages" className={label}>Ages (all if none)</label>
                <AgesPicker ages={ages} setAges={setAges} />
              </div>
            </div>
            <div className="flex items-end">
              <button type="submit" disabled={busy} className="w-full rounded-lg bg-accent px-5 py-[9px] text-[15px] font-bold text-white hover:bg-accent-hover disabled:opacity-60">
                {busy ? "Saving..." : "Get alerts"}
              </button>
            </div>
          </div>
          <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden="true" />
          {error && <p className="mt-2 text-sm font-bold text-accent" role="alert">{error}</p>}
        </form>
      )}
    </section>
  );
}
