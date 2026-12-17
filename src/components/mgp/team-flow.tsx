"use client";
// MyGuestPlayers team flow (Neil 2026-12-17): 1 Team, 2 Event, 3 My events. Kept simple on purpose.
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { ImageUpload } from "@/components/image-upload";
import { GENDERS, POSITIONS, US_STATE_NAMES } from "@/lib/guest-community";

type Ev = {
  id: string; tryout: boolean; name: string; startDate: string; endDate: string; ageGroups: string[]; gender: string;
  positions: string; city: string; state: string; description: string; imageUrl: string; videoUrl: string; originalPostUrl: string; status?: string;
};
type Team = { id: string; slug: string; teamName: string; city: string; state: string; contactEmail: string; logo: string; teamPhoto: string; events: Ev[] };

const YEARS = Array.from({ length: 14 }, (_, k) => String(2019 - k));
const POS = [...POSITIONS.filter((p) => p !== "Any position"), "Any position except GK"];
const GUEST_TEXT = "We're looking for guest players for this event. Please reach out if your player is interested.";
const TRYOUT_TEXT = "We're holding tryouts for permanent roster spots. Please reach out to learn more.";

const field = "w-full rounded-lg border-2 border-gray-300 px-3.5 py-2.5 text-[16px] text-primary focus:border-primary focus:outline-none bg-white";
const lbl = "block text-[15px] font-bold text-primary mb-1.5";
const redBtn = "rounded-lg bg-accent px-7 py-3 text-[16px] font-bold text-white hover:bg-accent-hover disabled:opacity-60";
const lineBtn = "rounded-lg border-2 border-primary px-5 py-2.5 text-[15px] font-bold text-primary hover:bg-primary hover:text-white";

const blankTeam = (email = ""): Team => ({ id: "", slug: "", teamName: "", city: "", state: "", contactEmail: email, logo: "", teamPhoto: "", events: [] });
const blankEvent = (t: Team): Ev => ({ id: "", tryout: false, name: "", startDate: "", endDate: "", ageGroups: [], gender: "", positions: "", city: t.city, state: t.state, description: GUEST_TEXT, imageUrl: "", videoUrl: "", originalPostUrl: "" });

async function call(body: Record<string, unknown>) {
  const r = await fetch("/api/guest-play/my-teams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong.");
  return j;
}

export function TeamFlow() {
  const { status, data: session } = useSession();
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [teamId, setTeamId] = useState("");
  const [step, setStep] = useState<"team" | "event" | "list">("list");
  const [teamForm, setTeamForm] = useState<Team>(blankTeam());
  const [ev, setEv] = useState<Ev | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load(selectId?: string) {
    const r = await fetch("/api/guest-play/my-teams");
    const list: Team[] = r.ok ? await r.json() : [];
    setTeams(list);
    const id = selectId || teamId || list[0]?.id || "";
    setTeamId(id);
    if (!list.length) { setTeamForm(blankTeam(session?.user?.email || "")); setStep("team"); }
    return list;
  }
  useEffect(() => { if (status === "authenticated") load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (status === "loading" || (status === "authenticated" && teams === null)) return <MgpPage><p className="text-muted">Loading...</p></MgpPage>;
  if (status !== "authenticated") {
    return (
      <MgpPage>
        <h1 className="text-3xl sm:text-[40px] font-extrabold text-primary">Post your team</h1>
        <p className="mt-2 mb-6 text-lg text-primary">Sign in or create a free account first.</p>
        <a href="/dashboard" className={redBtn}>Sign in or create account</a>
      </MgpPage>
    );
  }

  const team = teams?.find((t) => t.id === teamId) || null;
  const setT = (k: keyof Team) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setTeamForm({ ...teamForm, [k]: e.target.value });
  const setE = (k: keyof Ev) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => ev && setEv({ ...ev, [k]: e.target.value });

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy(false);
  }

  const saveTeam = () => run(async () => {
    if (teamForm.id) {
      await call({ action: "updateTeam", teamId: teamForm.id, ...teamForm });
      await load(teamForm.id); setStep("list");
    } else {
      const j = await call({ action: "createTeam", ...teamForm });
      const list = await load(j.id);
      const t = list.find((x) => x.id === j.id);
      if (t) { setEv(blankEvent(t)); setStep("event"); }
    }
  });
  const saveEvent = () => run(async () => {
    if (!team || !ev) return;
    await call({ action: "saveEvent", teamId: team.id, event: ev });
    await load(team.id); setEv(null); setStep("list");
  });
  const deleteEvent = (id: string) => run(async () => {
    if (!team || !window.confirm("Delete this event?")) return;
    await call({ action: "deleteEvent", teamId: team.id, eventId: id });
    await load(team.id);
  });
  const deleteTeam = () => run(async () => {
    if (!team || !window.confirm(`Delete ${team.teamName} and all its events? This can't be undone.`)) return;
    await call({ action: "deleteTeam", teamId: team.id });
    setTeamId(""); await load("");
  });

  const stepper = (
    <ol className="mb-6 flex flex-wrap gap-2 text-[14px] font-bold">
      {[["team", "1 Team"], ["event", "2 Event"], ["list", "3 My events"]].map(([k, t]) => (
        <li key={k} className={`rounded-full px-4 py-1.5 ${step === k ? "bg-primary text-white" : "bg-gray-100 text-primary"}`}>{t}</li>
      ))}
    </ol>
  );
  const err = error && <p role="alert" className="mt-4 rounded-lg bg-accent/10 px-4 py-3 text-accent font-semibold">{error}</p>;

  // Step 1: Team
  if (step === "team") {
    return (
      <MgpPage>
        <div className="mx-auto max-w-2xl">
          {stepper}
          <h1 className="text-3xl font-extrabold text-primary mb-5">{teamForm.id ? "Edit team" : "Your team"}</h1>
          <div className="space-y-4">
            <div><label className={lbl} htmlFor="tf-name">Team name</label><input id="tf-name" className={field} value={teamForm.teamName} onChange={setT("teamName")} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className={lbl} htmlFor="tf-state">Location</label>
                <select id="tf-state" className={field} value={teamForm.state} onChange={setT("state")}>
                  <option value="">Select state</option>{US_STATE_NAMES.map((n) => <option key={n}>{n}</option>)}<option>Abroad</option>
                </select></div>
              <div><label className={lbl} htmlFor="tf-city">City (optional)</label><input id="tf-city" className={field} value={teamForm.city} onChange={setT("city")} /></div>
            </div>
            <div><label className={lbl} htmlFor="tf-email">Contact email</label><input id="tf-email" type="email" className={field} value={teamForm.contactEmail} onChange={setT("contactEmail")} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(["logo", "teamPhoto"] as const).map((k) => (
                <div key={k}>
                  <p className={lbl}>{k === "logo" ? "Logo (optional)" : "Profile picture (optional)"}</p>
                  {teamForm[k] ? (
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={teamForm[k]} alt="" className="h-20 w-20 rounded-xl border border-gray-200 object-contain bg-white" />
                      <button type="button" className="text-accent font-bold" onClick={() => setTeamForm({ ...teamForm, [k]: "" })}>Remove</button>
                    </div>
                  ) : <ImageUpload onUploaded={(url) => setTeamForm((f) => ({ ...f, [k]: url }))} />}
                </div>
              ))}
            </div>
          </div>
          {err}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className={redBtn} disabled={busy} onClick={saveTeam}>{teamForm.id ? "Save" : "Next: add event"}</button>
            {teamForm.id && <button type="button" className={lineBtn} onClick={() => setStep("list")}>Cancel</button>}
          </div>
        </div>
      </MgpPage>
    );
  }

  // Step 2: Event
  if (step === "event" && ev && team) {
    const picked = ev.positions ? ev.positions.split(", ") : [];
    return (
      <MgpPage>
        <div className="mx-auto max-w-2xl">
          {stepper}
          <h1 className="text-3xl font-extrabold text-primary mb-1">{ev.id ? "Edit event" : "Add event"}</h1>
          <p className="mb-5 text-muted">{team.teamName}</p>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-[16px] font-semibold text-primary">
              <label className="inline-flex items-center gap-2"><input type="radio" checked={!ev.tryout} onChange={() => setEv({ ...ev, tryout: false, description: ev.description === TRYOUT_TEXT ? GUEST_TEXT : ev.description })} /> Guest players needed</label>
              <label className="inline-flex items-center gap-2"><input type="radio" checked={ev.tryout} onChange={() => setEv({ ...ev, tryout: true, description: ev.description === GUEST_TEXT ? TRYOUT_TEXT : ev.description })} /> Tryout</label>
            </div>
            <div><label className={lbl} htmlFor="ef-name">Event name</label><input id="ef-name" className={field} value={ev.name} onChange={setE("name")} placeholder={ev.tryout ? "Spring Tryouts" : "Presidents Day Cup"} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className={lbl} htmlFor="ef-start">Start date</label><input id="ef-start" type="date" className={field} value={ev.startDate} onChange={(e) => setEv({ ...ev, startDate: e.target.value, endDate: ev.endDate && ev.endDate >= e.target.value ? ev.endDate : e.target.value })} /></div>
              <div><label className={lbl} htmlFor="ef-end">End date</label><input id="ef-end" type="date" className={field} min={ev.startDate || undefined} value={ev.endDate} onChange={setE("endDate")} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><p className={lbl}>Birth year(s)</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {ev.ageGroups.map((a) => <button key={a} type="button" onClick={() => setEv({ ...ev, ageGroups: ev.ageGroups.filter((x) => x !== a) })} className="rounded-full bg-primary px-3 py-1 text-[14px] font-bold text-white">{a} ×</button>)}
                  <select aria-label="Add birth year" className={`${field} !w-auto`} value="" onChange={(e) => e.target.value && setEv({ ...ev, ageGroups: [...ev.ageGroups, e.target.value] })}>
                    <option value="">{ev.ageGroups.length ? "+ Add" : "Select"}</option>{YEARS.filter((y) => !ev.ageGroups.includes(y)).map((y) => <option key={y}>{y}</option>)}
                  </select>
                </div></div>
              <div><label className={lbl} htmlFor="ef-gender">Gender</label>
                <select id="ef-gender" className={field} value={ev.gender} onChange={setE("gender")}><option value="">Select</option>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></div>
            </div>
            <fieldset><legend className={lbl}>Positions</legend>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-[16px] text-primary">
                {POS.map((p) => { const on = picked.includes(p); return (
                  <label key={p} className="inline-flex items-center gap-2"><input type="checkbox" checked={on} onChange={() => setEv({ ...ev, positions: (on ? picked.filter((x) => x !== p) : [...picked, p]).join(", ") })} /> {p}</label>
                ); })}
              </div></fieldset>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className={lbl} htmlFor="ef-state">Location</label>
                <select id="ef-state" className={field} value={ev.state} onChange={setE("state")}><option value="">Select state</option>{US_STATE_NAMES.map((n) => <option key={n}>{n}</option>)}<option>Abroad</option></select></div>
              <div><label className={lbl} htmlFor="ef-city">City (optional)</label><input id="ef-city" className={field} value={ev.city} onChange={setE("city")} /></div>
            </div>
            <div><label className={lbl} htmlFor="ef-desc">Description</label><textarea id="ef-desc" rows={4} className={field} value={ev.description} onChange={setE("description")} /></div>
            <div><p className={lbl}>Image (optional)</p>
              {ev.imageUrl ? (
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ev.imageUrl} alt="" className="h-20 w-28 rounded-lg object-cover" />
                  <button type="button" className="text-accent font-bold" onClick={() => setEv({ ...ev, imageUrl: "" })}>Remove</button>
                </div>
              ) : <div className="max-w-md"><ImageUpload onUploaded={(url) => setEv((x) => (x ? { ...x, imageUrl: url } : x))} /></div>}
            </div>
            <div><label className={lbl} htmlFor="ef-video">Video link (optional)</label><input id="ef-video" type="url" className={field} value={ev.videoUrl} onChange={setE("videoUrl")} placeholder="https://" /></div>
            <div><label className={lbl} htmlFor="ef-fb">Facebook post link (optional)</label><input id="ef-fb" type="url" className={field} value={ev.originalPostUrl} onChange={setE("originalPostUrl")} placeholder="https://" /></div>
          </div>
          {err}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className={redBtn} disabled={busy} onClick={saveEvent}>{busy ? "Saving..." : "Publish"}</button>
            <button type="button" className={lineBtn} onClick={() => { setEv(null); setStep("list"); }}>Cancel</button>
          </div>
        </div>
      </MgpPage>
    );
  }

  // Step 3: My events
  return (
    <MgpPage>
      <div className="mx-auto max-w-2xl">
        {stepper}
        {teams && teams.length > 1 && (
          <select aria-label="Team" className={`${field} mb-4 !w-auto`} value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.teamName}</option>)}
          </select>
        )}
        {team && (<>
          <div className="flex items-center gap-4 mb-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={team.logo || "/myguestplayers-assets/brand/ring-mark.png"} alt="" className="h-16 w-16 rounded-xl border border-gray-200 bg-white object-contain p-1" />
            <div><h1 className="text-3xl font-extrabold text-primary">{team.teamName}</h1><p className="text-muted">{[team.city, team.state].filter(Boolean).join(", ")}</p></div>
          </div>
          <button type="button" className={redBtn} onClick={() => { setEv(blankEvent(team)); setStep("event"); }}>+ Add new event</button>
          <ul className="mt-5 divide-y divide-gray-200 border-y border-gray-200">
            {team.events.length === 0 && <li className="py-4 text-muted">No events yet.</li>}
            {team.events.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <span className={`mr-2 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase text-white ${e.tryout ? "bg-primary" : "bg-accent"}`}>{e.tryout ? "Tryout" : "Guest players"}</span>
                  <span className="text-[18px] font-bold text-primary">{e.name}</span>
                  <p className="text-[14px] text-muted">{[e.startDate, e.ageGroups.join(", "), e.gender].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="flex gap-4 font-bold">
                  <button type="button" className="text-primary hover:text-accent" onClick={() => { setEv({ ...e }); setStep("event"); }}>Edit</button>
                  <button type="button" className="text-accent" disabled={busy} onClick={() => deleteEvent(e.id)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
          {err}
          <div className="mt-8 flex flex-wrap gap-5 text-[15px] font-bold">
            <a href={`/guest-play/${team.slug}`} className="text-primary hover:text-accent">View team page</a>
            <button type="button" className="text-primary hover:text-accent" onClick={() => { setTeamForm(team); setStep("team"); }}>Edit team</button>
            <button type="button" className="text-primary hover:text-accent" onClick={() => { setTeamForm(blankTeam(session?.user?.email || "")); setStep("team"); }}>+ Add another team</button>
            <button type="button" className="text-accent" disabled={busy} onClick={deleteTeam}>Delete team profile</button>
          </div>
        </>)}
      </div>
    </MgpPage>
  );
}
