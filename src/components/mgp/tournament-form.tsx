"use client";
// Tournament directors add a tournament on myguestplayers.com (Neil 2026-12-22). Saved as a Soccer Near Me
// tournament (same /api/listings flow), so it shows on /tournaments here and on soccer-near-me.com.
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { ImageUpload } from "@/components/image-upload";
import { AGE_GROUPS, US_STATE_NAMES } from "@/lib/guest-community";
import { checkOptionalHttpUrl } from "@/lib/safe-url";

const field = "w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-[15px] text-primary placeholder:text-gray-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const lbl = "block text-[15px] font-bold text-primary mb-1.5";
const FORMATS = ["11v11", "9v9", "7v7", "Small-sided", "Futsal", "Mixed"];
const GENDERS = ["Boys", "Girls", "Boys & Girls", "Coed"];
const U_AGES = AGE_GROUPS.filter((a) => a.startsWith("U"));

/** "June 13–15, 2027" style text that the site's date reader understands. */
function datesText(start: string, end: string): string {
  const d = (v: string) => new Date(`${v}T12:00:00Z`);
  const md = (v: string) => d(v).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
  const y = (v: string) => d(v).getUTCFullYear();
  if (!end || end === start) return `${md(start)}, ${y(start)}`;
  if (start.slice(0, 7) === end.slice(0, 7)) return `${md(start)}-${d(end).getUTCDate()}, ${y(end)}`;
  return `${md(start)}${y(start) !== y(end) ? `, ${y(start)}` : ""} - ${md(end)}, ${y(end)}`;
}

export function TournamentForm() {
  const { status, data: session } = useSession();
  const [f, setF] = useState({ name: "", organizer: "", start: "", end: "", city: "", state: "", gender: "", level: "", entryFee: "", format: "", registrationUrl: "", email: "", description: "" });
  const [ages, setAges] = useState<string[]>([]);
  const [logo, setLogo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  if (status === "loading") return <MgpPage><p className="py-20 text-center text-muted">Loading...</p></MgpPage>;
  if (status !== "authenticated") {
    return (
      <MgpPage>
        <h1 className="text-4xl sm:text-[44px] font-bold text-primary">Add a tournament</h1>
        <p className="mt-3 text-lg text-primary">Tournament directors: sign in or create a free account to add your event.</p>
        <a href={`/dashboard?next=${encodeURIComponent("/tournaments/new")}`} className="mt-6 inline-flex rounded-lg bg-accent px-8 py-3.5 text-[17px] font-bold text-white hover:bg-accent-hover">Sign in / Sign up</a>
      </MgpPage>
    );
  }

  const toggleAge = (a: string) => setAges((x) => (x.includes(a) ? x.filter((y) => y !== a) : [...x, a]));
  // "U10–U14" when the picked ages run in order, else "U9, U11".
  const agesText = () => {
    const picked = U_AGES.filter((a) => ages.includes(a));
    if (picked.length < 2) return picked.join("");
    const idx = picked.map((a) => U_AGES.indexOf(a));
    return idx.every((v, k) => k === 0 || v === idx[k - 1] + 1) ? `${picked[0]}–${picked[picked.length - 1]}` : picked.join(", ");
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!ages.length) return setError("Pick at least one age group.");
    if (f.end && f.end < f.start) return setError("The end date is before the start date.");
    if (!checkOptionalHttpUrl(f.registrationUrl).ok || !f.registrationUrl.trim()) return setError("Add the registration link (starting with https://).");
    setBusy(true);
    const data = {
      name: f.name.trim(), organizer: f.organizer.trim(), dates: datesText(f.start, f.end), city: f.city.trim(), state: f.state, country: "United States",
      ageGroups: agesText(), gender: f.gender, level: f.level.trim(), entryFee: f.entryFee.trim(), format: f.format,
      description: f.description.trim(), registrationUrl: f.registrationUrl.trim(), email: f.email.trim() || session?.user?.email || "", region: "US", logo,
    };
    const r = await fetch("/api/listings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "tournament", data }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.slug) { setBusy(false); setError(j.error || "Could not save your tournament."); return; }
    window.location.href = `/tournaments/${j.slug}?added=1`;
  }

  return (
    <MgpPage>
      <h1 className="text-4xl sm:text-[44px] font-bold text-primary">Add a tournament</h1>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label htmlFor="t-name" className={lbl}>Tournament name</label><input id="t-name" required maxLength={120} value={f.name} onChange={set("name")} className={field} /></div>
          <div><label htmlFor="t-org" className={lbl}>Organizer / club</label><input id="t-org" required maxLength={120} value={f.organizer} onChange={set("organizer")} className={field} /></div>
          <div><label htmlFor="t-start" className={lbl}>Start date</label><input id="t-start" type="date" required value={f.start} onChange={set("start")} className={field} /></div>
          <div><label htmlFor="t-end" className={lbl}>End date (optional)</label><input id="t-end" type="date" min={f.start || undefined} value={f.end} onChange={set("end")} className={field} /></div>
          <div><label htmlFor="t-city" className={lbl}>City</label><input id="t-city" required maxLength={80} value={f.city} onChange={set("city")} className={field} /></div>
          <div>
            <label htmlFor="t-state" className={lbl}>State</label>
            <select id="t-state" required value={f.state} onChange={set("state")} className={field}>
              <option value="">Select state</option>
              {US_STATE_NAMES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className={lbl}>Age groups</legend>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {U_AGES.map((a) => (
              <label key={a} className={`flex items-center justify-center rounded-md border-2 py-2 text-[15px] font-bold cursor-pointer ${ages.includes(a) ? "border-primary bg-primary text-white" : "border-gray-300 text-primary hover:border-primary"}`}>
                <input type="checkbox" className="sr-only" checked={ages.includes(a)} onChange={() => toggleAge(a)} />{a}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="t-gender" className={lbl}>Gender</label>
            <select id="t-gender" required value={f.gender} onChange={set("gender")} className={field}>
              <option value="">Select</option>
              {GENDERS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="t-format" className={lbl}>Format</label>
            <select id="t-format" value={f.format} onChange={set("format")} className={field}>
              <option value="">Select</option>
              {FORMATS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div><label htmlFor="t-level" className={lbl}>Level (optional)</label><input id="t-level" maxLength={80} value={f.level} onChange={set("level")} className={field} placeholder="e.g. Competitive, Rec" /></div>
          <div><label htmlFor="t-fee" className={lbl}>Entry fee (optional)</label><input id="t-fee" maxLength={60} value={f.entryFee} onChange={set("entryFee")} className={field} placeholder="e.g. $650 per team" /></div>
          <div><label htmlFor="t-url" className={lbl}>Registration link</label><input id="t-url" type="url" required value={f.registrationUrl} onChange={set("registrationUrl")} className={field} placeholder="https://" /></div>
          <div><label htmlFor="t-email" className={lbl}>Contact email</label><input id="t-email" type="email" value={f.email || (session?.user?.email ?? "")} onChange={set("email")} className={field} /></div>
        </div>
        <div><label htmlFor="t-desc" className={lbl}>Description (optional)</label><textarea id="t-desc" rows={4} maxLength={3000} value={f.description} onChange={set("description")} className={field} /></div>
        <div>
          <p className={lbl}>Logo (optional)</p>
          {logo ? (
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt="" className="h-16 w-16 rounded-md border border-gray-200 object-contain bg-white" />
              <button type="button" onClick={() => setLogo("")} className="text-[15px] font-bold text-accent">Remove</button>
            </div>
          ) : <div className="max-w-md"><ImageUpload onUploaded={setLogo} /></div>}
        </div>
        {error && <p role="alert" className="rounded-lg bg-accent/10 px-4 py-3 text-accent font-semibold">{error}</p>}
        <button type="submit" disabled={busy} className="w-full sm:w-auto rounded-lg bg-accent px-8 py-3.5 text-[17px] font-bold text-white hover:bg-accent-hover disabled:opacity-60">{busy ? "Saving..." : "Add tournament"}</button>
      </form>
    </MgpPage>
  );
}

/** "Your tournament is live" after adding one (?added=1). */
export function TournamentAddedNote() {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(new URLSearchParams(window.location.search).get("added") === "1"); }, []);
  if (!show) return null;
  return <p role="status" className="mb-4 rounded-lg bg-[#e7eff8] px-4 py-3 text-[16px] font-bold text-primary">Your tournament is live.</p>;
}
