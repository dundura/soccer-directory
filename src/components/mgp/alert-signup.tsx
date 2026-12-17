"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { AGE_GROUPS, GENDERS, US_STATE_NAMES } from "@/lib/guest-community";

const field = "w-full rounded-md border-2 border-gray-200 bg-white px-3.5 py-2.5 text-[16px] text-primary focus:outline-none focus:border-primary";
const label = "block text-[15px] font-bold text-primary mb-1.5";

const STATUS_TEXT: Record<string, string> = {
  confirmed: "Your alerts are confirmed.",
  unsubscribed: "You're unsubscribed. You won't get any more alerts.",
  invalid: "That link didn't work. It may already have been used.",
};

/** "Get alerts for new listings near you". Sign-in is optional. */
export function AlertSignup({ defaultKind = "both", compact = false }: { defaultKind?: "team" | "player" | "both"; compact?: boolean }) {
  const { data: session } = useSession();
  const params = useSearchParams();
  const status = params.get("alerts");
  const [email, setEmail] = useState("");
  const [kind, setKind] = useState(defaultKind);
  const [ages, setAges] = useState<string[]>([]);
  const [gender, setGender] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(!compact);

  const toggleAge = (a: string) => setAges((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));
  const chip = (a: string) => (
    <button key={a} type="button" aria-pressed={ages.includes(a)} onClick={() => toggleAge(a)}
      className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${ages.includes(a) ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-primary hover:border-primary"}`}>{a}</button>
  );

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

  return (
    <section id="alerts" aria-labelledby="alerts-heading" className="scroll-mt-24 rounded-xl border border-gray-200 bg-[#F5F6F8] p-5 sm:p-7">
      <h2 id="alerts-heading" className="text-xl sm:text-2xl font-bold text-primary">Get alerts for new listings near you</h2>
      {status && STATUS_TEXT[status] && <p className="mt-2 text-[15px] font-bold text-primary">{STATUS_TEXT[status]}</p>}
      {done ? (
        <p className="mt-3 text-[16px] text-primary" role="status">You&apos;re signed up. Before we send any alerts, we&apos;ll email you a link to confirm.</p>
      ) : !open ? (
        <button type="button" onClick={() => setOpen(true)} className="mt-3 rounded-lg bg-primary px-5 py-2.5 text-[15px] font-bold text-white hover:bg-primary/90">Set up alerts</button>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="alert-email" className={label}>Email</label>
              <input id="alert-email" type="email" required={!session?.user?.email} value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder={session?.user?.email || "you@example.com"} className={field} autoComplete="email" />
            </div>
            <div>
              <label htmlFor="alert-kind" className={label}>Listings</label>
              <select id="alert-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={field}>
                <option value="team">Teams needing players</option>
                <option value="player">Players looking for a team</option>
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
              <input id="alert-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} className={field} placeholder="Leave empty for the whole state" />
            </div>
            <div>
              <label htmlFor="alert-gender" className={label}>Gender</label>
              <select id="alert-gender" value={gender} onChange={(e) => setGender(e.target.value)} className={field}>
                <option value="">Any</option>
                {GENDERS.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
          </div>
          <fieldset>
            <legend className={label}>Age groups <span className="font-normal text-muted">(none selected = all)</span></legend>
            <div className="flex flex-wrap gap-2">{AGE_GROUPS.filter((a) => a.startsWith("U")).map(chip)}</div>
            <details className="mt-2">
              <summary className="cursor-pointer text-sm font-bold text-primary">Birth years</summary>
              <div className="mt-2 flex flex-wrap gap-2">{AGE_GROUPS.filter((a) => !a.startsWith("U")).map(chip)}</div>
            </details>
          </fieldset>
          <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden="true" />
          {error && <p className="text-sm font-bold text-accent" role="alert">{error}</p>}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button type="submit" disabled={busy} className="rounded-lg bg-accent px-6 py-3 text-[16px] font-bold text-white hover:bg-accent-hover disabled:opacity-60">
              {busy ? "Saving..." : "Get alerts"}
            </button>
            <p className="text-sm text-muted">We&apos;ll ask you to confirm by email first. Unsubscribe any time.</p>
          </div>
        </form>
      )}
    </section>
  );
}
