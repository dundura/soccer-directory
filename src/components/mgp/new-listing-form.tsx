"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { MgpPage, TryoutNote } from "@/components/mgp/mgp-ui";
import { ImageUpload } from "@/components/image-upload";
import { CharCount } from "@/components/char-count";
import { AGE_GROUPS, GENDERS, LEVELS, LIMITS, POSITIONS, US_STATE_NAMES, type ListingKind } from "@/lib/guest-community";
import { checkOptionalHttpUrl } from "@/lib/safe-url";
import { TeamNamePicker } from "@/components/mgp/team-name-picker";
import { MGP_AVATAR_IDS, mgpAvatarSrc } from "@/lib/mgp-avatars";

const field = "w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-[15px] text-primary placeholder:text-gray-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelCls = "block text-[15px] font-bold text-primary mb-1.5";
const outlineBtn = "inline-flex items-center justify-center rounded-md border-2 border-gray-300 px-5 py-2.5 text-[17px] font-bold text-primary hover:border-primary transition-colors";

type Profile = { id: string; slug: string; playerName: string };

/** "What you can post" box (Neil 2026-12-29): the page makes clear there are three kinds of listings. */
function PostChoices({ signedIn }: { signedIn: boolean }) {
  const to = (href: string) => (signedIn ? href : `/dashboard?next=${encodeURIComponent(href)}`);
  const items = [
    { icon: "⚽", title: "Guest player listing.", text: "Your player wants a guest spot, or your team needs a guest player.", href: signedIn ? "#post-form" : to("/guest-play/posts/new"), cta: signedIn ? "Post below" : "Post a listing" },
    { icon: "🛡️", title: "Your team.", text: "Create a team page. Guest spots you post show on it.", href: to("/dashboard?type=team"), cta: "Create a team" },
    { icon: "🎯", title: "Your soccer services.", text: "Training, coaching, camps, photos or any soccer service.", href: to("/dashboard?type=service"), cta: "List a service" },
  ];
  return (
    <section className="mt-5 rounded-xl border-2 border-primary/15 bg-[#f4f7fb] p-5">
      <h2 className="text-xl font-bold text-primary">What you can post.</h2>
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {items.map((it) => (
          <a key={it.title} href={it.href} className="group flex flex-col rounded-lg border border-gray-200 bg-white p-4 hover:border-primary transition-colors">
            <span className="text-2xl" aria-hidden>{it.icon}</span>
            <span className="mt-2 text-[17px] font-bold text-primary">{it.title}</span>
            <span className="mt-1 text-[15px] text-primary/80">{it.text}</span>
            <span className="mt-3 text-[15px] font-bold text-accent group-hover:underline">{it.cta} →</span>
          </a>
        ))}
      </div>
    </section>
  );
}

/** The post form. adminQuickAdd: "Add listing for someone" (admins only; typed by the admin
 *  with the poster's permission, attributed to MyGuestPlayers, original post link required). */
/** editSlug: the owner edits their post (same form, filled in). */
export function NewListingForm({ adminQuickAdd = false, editSlug = "" }: { adminQuickAdd?: boolean; editSlug?: string }) {
  const { status, data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const [permission, setPermission] = useState(false);
  const endsAt = ""; // automatic: a team post ends after its event dates (Neil 2026-12-17)
  // ?kind=team opens on Team seeking players (the dashboard's + Team Event Listing button).
  const [kind, setKind] = useState<ListingKind>("player");
  useEffect(() => { if (!editSlug && new URLSearchParams(window.location.search).get("kind") === "team") setKind("team"); }, [editSlug]);
  // Edit: load the owner's copy (with the private parent fields) and fill the form.
  useEffect(() => {
    if (!editSlug) return;
    fetch(`/api/guest-play/posts/${editSlug}?edit=1`).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d) { setError("You can only edit your own listing."); return; }
      setKind(d.kind);
      setForm((f) => ({ ...f, title: d.title, body: d.body, ageGroup: d.ageGroup, birthMonth: d.birthMonth, gender: d.gender, location: d.location, position: d.position,
        eventName: d.eventName, eventDates: d.eventDates, level: d.level, videoUrl: d.videoUrl, originalPostUrl: d.originalPostUrl, websiteUrl: d.websiteUrl || "",
        playerName: d.playerName, parentName: d.parentName, parentEmail: d.parentEmail }));
      setPhotos(d.photos || []);
      setAvatarId(d.photos?.length ? "" : d.avatarId || "");
    }).catch(() => setError("Could not load the listing."));
  }, [editSlug]);
  const [form, setForm] = useState({
    title: "", ageGroup: "", gender: "", location: "", position: "", body: "",
    eventName: "", eventDates: "", level: "", birthMonth: "", parentEmail: "", parentName: "", playerName: "", videoUrl: "", originalPostUrl: "", playerProfileId: "",
    teamName: "", teamId: "", websiteUrl: "",
  });
  // ?teamId=&teamName= (the team page's owner "Add guest player spot" button): the listing starts linked
  // to that team, so it shows on the team's page and on the guest play board (Neil 2026-12-26).
  useEffect(() => {
    if (editSlug) return;
    const p = new URLSearchParams(window.location.search);
    const teamId = (p.get("teamId") || "").slice(0, 60), teamName = (p.get("teamName") || "").slice(0, 120);
    if (teamId && teamName) setForm((f) => ({ ...f, teamId, teamName }));
  }, [editSlug]);
  const [photos, setPhotos] = useState<string[]>([]);
  // Player posts: male/female avatar when there's no photo (Neil 2026-12-23). Starts unchecked; never guessed from gender.
  const [avatarId, setAvatarId] = useState("");
  const tryout = false; // tryouts are set per event on the team listing, not on posts (Neil 2026-12-17)
  // Players: Description starts filled in with a general note they can edit (Neil 2026-12-17).
  const PLAYER_BODY = "My player is looking for guest player spots at tournaments, showcases and trips. Please reach out if your team needs a player.";
  useEffect(() => {
    setForm((f) => (kind === "player" && !f.body ? { ...f, body: PLAYER_BODY } : kind === "team" && f.body === PLAYER_BODY ? { ...f, body: "" } : f));
  }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  // Players: email alerts for new team opportunities in the states they pick (Neil 2026-12-17).
  const [alerts, setAlerts] = useState(true);
  const [alertStates, setAlertStates] = useState<string[]>([]);
  const [showPhotos, setShowPhotos] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/guest-play/my-profiles").then((r) => (r.ok ? r.json() : [])).then((d) => setProfiles(Array.isArray(d) ? d : [])).catch(() => {});
  }, [status]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  if (status === "loading") {
    return <MgpPage><p className="py-20 text-center text-muted">Loading...</p></MgpPage>;
  }

  if (adminQuickAdd && status === "authenticated" && !isAdmin) {
    return <MgpPage><h1 className="text-3xl font-bold text-primary">Admins only</h1><p className="mt-3 text-lg text-primary">This page is for MyGuestPlayers admins.</p></MgpPage>;
  }

  if (status !== "authenticated") {
    return (
      <MgpPage>
        <h1 className="text-4xl sm:text-[44px] font-bold text-primary">Post a listing</h1>
        <a href="https://www.anytime-soccer.com/?utm_source=myguestplayers&utm_medium=post-listing&utm_campaign=sponsor" target="_blank" rel="noopener sponsored" className="mt-1 inline-block text-[14px] text-primary/70 hover:text-primary">Sponsored by <span className="font-semibold underline underline-offset-2">Anytime Soccer Training</span></a>
        <PostChoices signedIn={false} />
        <p className="mt-3 text-lg text-primary">Sign in to post a listing. It only takes a minute to create an account.</p>
        <a href={`/dashboard?next=${encodeURIComponent(`/guest-play/posts/new?kind=${kind}`)}`} className="mt-6 inline-flex rounded-lg bg-accent px-8 py-3.5 text-[17px] font-bold text-white hover:bg-accent-hover">Sign in / Sign up</a>
      </MgpPage>
    );
  }

  // e.g. "Guest player: U12 Boys Midfielder"
  function playerTitle() {
    const bits = [[form.ageGroup, form.gender].filter(Boolean).join(" "), form.position].filter(Boolean).join(" ");
    // The player's name is the title (Neil 2026-12-17); the details stay as the fallback.
    if (form.playerName.trim()) return form.playerName.trim().slice(0, LIMITS.title);
    return (bits ? `Guest player: ${bits}` : "Guest player available").slice(0, LIMITS.title);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const errs: Record<string, string> = {};
    if (!checkOptionalHttpUrl(form.videoUrl).ok) errs.videoUrl = "Enter a full link starting with https://";
    if (!checkOptionalHttpUrl(form.originalPostUrl).ok) errs.originalPostUrl = "Enter a full link starting with https://";
    if (adminQuickAdd && !form.originalPostUrl.trim()) errs.originalPostUrl = "Add the link to the original post.";
    if (adminQuickAdd && !permission) errs.permission = "Confirm you have the poster's permission.";
    if (kind === "player" && !form.position) errs.position = "Pick at least one position.";
    if (kind === "player" && !photos.length && !avatarId) errs.avatar = "Choose an avatar or upload a photo.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      if (editSlug) {
        const r = await fetch(`/api/guest-play/posts/${editSlug}`, { method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, parentEmail: form.parentEmail || session?.user?.email || "", photos, avatarId: photos.length ? "" : avatarId }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Could not save.");
        window.location.href = `/guest-play/posts/${editSlug}`;
        return;
      }
      const res = await fetch("/api/guest-play/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingType: kind, tryout: kind === "team" && tryout, ...form, title: kind === "player" ? playerTitle() : form.title, parentEmail: kind === "player" ? (form.parentEmail || session?.user?.email || "") : "", playerProfileId: kind === "player" && !adminQuickAdd ? form.playerProfileId : "", photos, avatarId: kind === "player" && !photos.length ? avatarId : "", endsAt,
          ...(adminQuickAdd ? { addedByAdmin: true, permission } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      if (kind === "player" && !adminQuickAdd && alerts) {
        const email = form.parentEmail || session?.user?.email || "";
        await Promise.all(alertStates.map((state) => fetch("/api/guest-play/alerts", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, kind: "team", ageGroups: form.ageGroup ? [form.ageGroup] : [], gender: form.gender, state, city: "" }),
        }).catch(() => null)));
      }
      window.location.href = `/guest-play/posts/${json.slug}?published=1`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish listing");
      setSubmitting(false);
    }
  }

  const kindBtn = (k: ListingKind, text: string) => (
    <button
      type="button"
      aria-pressed={kind === k}
      onClick={() => { setKind(k); const u = new URL(window.location.href); u.searchParams.set("kind", k); window.history.replaceState(null, "", u); /* refresh keeps the tab (Neil 2026-12-17) */ }}
      className={`rounded-md py-3 text-[17px] font-bold border-2 transition-colors ${kind === k ? "bg-primary border-primary text-white" : "bg-white border-gray-300 text-primary hover:border-primary"}`}
    >
      {text}
    </button>
  );

  return (
    <MgpPage>
      <h1 className="text-4xl sm:text-[44px] font-bold text-primary">{editSlug ? "Edit your listing" : adminQuickAdd ? "Add listing for someone" : "Post a listing"}</h1>
      {/* Sponsor line (Neil 2026-12-20). */}
      <div><a href="https://www.anytime-soccer.com/?utm_source=myguestplayers&utm_medium=post-listing&utm_campaign=sponsor" target="_blank" rel="noopener sponsored" className="mt-1 inline-block text-[14px] text-primary/70 hover:text-primary">Sponsored by <span className="font-semibold underline underline-offset-2">Anytime Soccer Training</span></a></div>
      {adminQuickAdd && (
        <p className="mt-2 text-[16px] text-primary">Type the listing in from the poster&apos;s post, with their permission. It is published as &quot;Added by MyGuestPlayers&quot; with a link to the original post. Nothing is imported from Facebook.</p>
      )}
      {!editSlug && !adminQuickAdd && <PostChoices signedIn />}
      <form id="post-form" onSubmit={handleSubmit} className="mt-5 space-y-4 scroll-mt-24">
        {!editSlug && <fieldset>
          <legend className="text-lg font-bold text-primary mb-3">{adminQuickAdd ? "What are you posting?" : "Post a guest player listing."}</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {kindBtn("player", "Player seeking a team")}
            {kindBtn("team", "Team seeking players")}
          </div>
        </fieldset>}

        {kind === "player" && !adminQuickAdd && (
          <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="playerName" className={labelCls}>Player name</label>
              <input id="playerName" required maxLength={80} value={form.playerName} onChange={set("playerName")} className={field} />
            </div>
            <div>
              <label htmlFor="parentName" className={labelCls}>Parent or guardian name</label>
              <input id="parentName" required maxLength={80} value={form.parentName} onChange={set("parentName")} className={field} />
            </div>
          </div>
          <div>
            <label htmlFor="parentEmail" className={labelCls}>Parent or guardian email</label>
            <input id="parentEmail" type="email" required value={form.parentEmail || (session?.user?.email ?? "")} onChange={set("parentEmail")} className={field} placeholder="parent@email.com" />
          </div>
          {!editSlug && <fieldset>
            <legend className={labelCls}>Email me new team opportunities</legend>
            <div className="flex gap-6 text-[16px] font-semibold text-primary">
              <label className="inline-flex items-center gap-2"><input type="radio" name="alerts" checked={alerts} onChange={() => setAlerts(true)} /> Yes</label>
              <label className="inline-flex items-center gap-2"><input type="radio" name="alerts" checked={!alerts} onChange={() => setAlerts(false)} /> No</label>
            </div>
            {alerts && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {alertStates.map((st) => (
                  <button key={st} type="button" onClick={() => setAlertStates(alertStates.filter((x) => x !== st))} className="rounded-full bg-primary px-3 py-1.5 text-[14px] font-bold text-white" aria-label={`Remove ${st}`}>{st} ×</button>
                ))}
                <select aria-label="Add a state" value="" onChange={(e) => e.target.value && setAlertStates([...alertStates, e.target.value])} className={`${field} !w-auto`}>
                  <option value="">{alertStates.length ? "+ Add another state" : "Pick your state(s)"}</option>
                  {US_STATE_NAMES.filter((n) => !alertStates.includes(n)).map((n) => <option key={n}>{n}</option>)}
                </select>
              </div>
            )}
          </fieldset>}
          </>
        )}

        {/* Players: no title to write; every player is looking for guest play, so it's built from their details (Neil 2026-12-17). */}
        {kind === "team" && !adminQuickAdd && !editSlug && <TryoutNote />}
        {/* One form: the team name links the listing to its Soccer Near Me team page, or makes one (Neil 2026-12-17). */}
        {kind === "team" && !adminQuickAdd && !editSlug && (
          <TeamNamePicker value={form.teamName} teamId={form.teamId} inputClass={field} labelClass={labelCls}
            onChange={(teamName, teamId) => setForm((f) => ({ ...f, teamName, teamId }))} />
        )}
        {kind === "team" && <div>
          <label htmlFor="title" className={labelCls}>Post title</label>
          <input id="title" required maxLength={LIMITS.title} value={form.title} onChange={set("title")} className={field} aria-describedby="title-count"
            placeholder="Who do you need, and for what?" />
          <CharCount id="title-count" n={form.title.length} max={LIMITS.title} />
        </div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.1fr_1fr] gap-4">
          <div>
            <label htmlFor="ageGroup" className={labelCls}>Birth year</label>
            {true ? ( /* teams too (Neil 2026-12-17) */
              // Players: birth year only, 2006 to 2019 like the player profile (Neil 2026-12-17).
              <div className="flex gap-2">
                <select id="ageGroup" required value={form.ageGroup} onChange={set("ageGroup")} className={field}>
                  <option value="">Select birth year</option>
                  {Array.from({ length: 14 }, (_, k) => String(2019 - k)).map((y) => <option key={y}>{y}</option>)}
                </select>
                {/* Month shows once a year is picked, in the same box row (players only). */}
                {kind === "player" && form.ageGroup && (
                  <select id="birthMonth" aria-label="Birth month" value={form.birthMonth} onChange={set("birthMonth")} className={field}>
                    <option value="">Month</option>
                    {["January","February","March","April","May","June","July","August","September","October","November","December"].map((m) => <option key={m}>{m}</option>)}
                  </select>
                )}
              </div>
            ) : (
            <select id="ageGroup" required value={form.ageGroup} onChange={set("ageGroup")} className={field}>
              <option value="">Select age group</option>
              <optgroup label="Age group">{AGE_GROUPS.filter((a) => a.startsWith("U")).map((a) => <option key={a}>{a}</option>)}</optgroup>
              <optgroup label="Birth year">{AGE_GROUPS.filter((a) => !a.startsWith("U")).map((a) => <option key={a}>{a}</option>)}</optgroup>
            </select>
            )}
          </div>
          <div>
            <label htmlFor="gender" className={labelCls}>Gender</label>
            <select id="gender" required value={form.gender} onChange={set("gender")} className={field}>
              <option value="">Select gender</option>
              {kind === "player"
                ? [["Boys", "Male"], ["Girls", "Female"]].map(([v, t]) => <option key={v} value={v}>{t}</option>)
                : GENDERS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="location" className={labelCls}>State</label>
            {true ? ( /* teams too (Neil 2026-12-17) */
              // Players: pick a state, Abroad last (Neil 2026-12-17).
              <select id="location" required value={form.location} onChange={set("location")} className={field}>
                <option value="">Select state</option>
                {US_STATE_NAMES.map((n) => <option key={n}>{n}</option>)}
                <option>Abroad</option>
              </select>
            ) : (
            <input id="location" required maxLength={LIMITS.location} value={form.location} onChange={set("location")} className={field} placeholder="City, state or country" />
            )}
          </div>
          <div>
            {/* Tick one or more; required for players, optional for teams (Neil 2026-12-17). */}
              <fieldset>
                <legend className={labelCls}>{kind === "team" ? "Positions needed (optional)" : "Positions"}</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-[16px] text-primary">
                  {[...POSITIONS.filter((p) => p !== "Any position"), "Any position except GK"].map((p) => {
                    const picked = form.position ? form.position.split(", ") : [];
                    const on = picked.includes(p);
                    return (
                      <label key={p} className="inline-flex items-center gap-2">
                        <input type="checkbox" checked={on} onChange={() => setForm({ ...form, position: (on ? picked.filter((x) => x !== p) : [...picked, p]).join(", ") })} /> {p}
                      </label>
                    );
                  })}
                </div>
                {fieldErrors.position && <p className="mt-1 text-sm text-accent">{fieldErrors.position}</p>}
              </fieldset>
          </div>
        </div>

        <div>
          <label htmlFor="body" className={labelCls}>Description</label>
          <textarea id="body" required rows={3} maxLength={LIMITS.body} value={form.body} onChange={set("body")} className={field + " resize-y"}
            placeholder={kind === "player" ? "Tell teams about your player" : "Describe the opportunity, dates, event or other details."} aria-describedby="body-count" />
          <CharCount id="body-count" n={form.body.length} max={LIMITS.body} />
        </div>

        {kind === "player" ? null : showMore ? ( /* teams only (Neil 2026-12-17) */
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="eventName" className={labelCls}>Event or tournament (optional)</label>
              <input id="eventName" maxLength={LIMITS.short} value={form.eventName} onChange={set("eventName")} className={field} placeholder="e.g. Presidents Day Cup" />
            </div>
            <div>
              <label htmlFor="eventDates" className={labelCls}>Dates (optional)</label>
              <input id="eventDates" maxLength={LIMITS.short} value={form.eventDates} onChange={set("eventDates")} className={field} placeholder="e.g. Feb 14-16, 2027" />
            </div>
            <div>
              <label htmlFor="level" className={labelCls}>Level (optional)</label>
              <select id="level" value={form.level} onChange={set("level")} className={field}>
                <option value="">Select level</option>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setShowMore(true)} className="text-[15px] font-bold text-accent hover:underline">
            + Add event, dates or level (optional)
          </button>
        )}

        {kind === "player" && (
          <fieldset aria-describedby={fieldErrors.avatar ? "avatar-err" : undefined}>
            <legend className={labelCls}>Player photo</legend>
            <p className="-mt-1 mb-3 text-[15px] text-muted">Choose an avatar or upload a photo.</p>
            {photos.length === 0 && (
              <div className="grid grid-cols-2 gap-3.5 max-w-[420px]">
                {MGP_AVATAR_IDS.map((id) => (
                  <label key={id} className="cursor-pointer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mgpAvatarSrc(id)} alt="" width={210} height={160}
                      className={`block w-full aspect-[105/80] rounded-[12px] object-cover ${avatarId === id ? "outline outline-[3px] outline-offset-2 outline-[#164975]" : ""}`}
                      style={{ objectPosition: "50% 51%" }} />
                    <span className="flex items-center justify-center gap-1.5 py-3 text-[15px] font-bold text-primary">
                      <input type="radio" name="avatarId" value={id} checked={avatarId === id} onChange={() => setAvatarId(id)} className="h-[17px] w-[17px] accent-[#133e61]" />
                      {id === "male" ? "Male" : "Female"}
                    </span>
                  </label>
                ))}
              </div>
            )}
            {fieldErrors.avatar && <p id="avatar-err" className="mt-1 text-sm text-accent">{fieldErrors.avatar}</p>}
          </fieldset>
        )}

        <div>
          <p className={labelCls}>Photos or highlight video (optional)</p>
          {kind === "team" && <p className="-mt-1 mb-2 text-[15px] text-muted">Your first photo is the listing image in the header. No photo, no image.</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setShowPhotos(true)} className={outlineBtn}>+ Add photos</button>
            <button type="button" onClick={() => setShowVideo(true)} className={outlineBtn}>+ Add video link</button>
          </div>
          {(showPhotos || photos.length > 0) && (
            <div className="mt-3 space-y-3">
              {photos.length > 0 && (
                <ul className="flex flex-wrap gap-3">
                  {photos.map((url) => (
                    <li key={url} className="relative">
                      <img src={url} alt="" className="h-20 w-28 rounded-md object-cover border border-gray-200" />
                      <button type="button" onClick={() => setPhotos((p) => p.filter((x) => x !== url))} aria-label="Remove photo"
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-primary text-white text-sm leading-6">×</button>
                    </li>
                  ))}
                </ul>
              )}
              {photos.length < LIMITS.photos && (
                <div className="max-w-md"><ImageUpload onUploaded={(url) => { setPhotos((p) => [...p, url].slice(0, LIMITS.photos)); setAvatarId(""); /* a photo replaces the avatar */ }} /></div>
              )}
            </div>
          )}
          {showVideo && (
            <div className="mt-3">
              <label htmlFor="videoUrl" className="sr-only">Highlight video link</label>
              <input id="videoUrl" type="url" value={form.videoUrl} onChange={set("videoUrl")} className={field} placeholder="YouTube, Vimeo or other video link (https://...)"
                aria-invalid={!!fieldErrors.videoUrl} aria-describedby={fieldErrors.videoUrl ? "videoUrl-err" : undefined} />
              {fieldErrors.videoUrl && <p id="videoUrl-err" className="mt-1 text-sm text-accent">{fieldErrors.videoUrl}</p>}
            </div>
          )}
        </div>

        {kind === "player" && profiles.length > 0 && !adminQuickAdd && (
          <div>
            <label htmlFor="playerProfileId" className={labelCls}>Attach a player profile (optional)</label>
            <select id="playerProfileId" value={form.playerProfileId} onChange={set("playerProfileId")} className={field + " sm:max-w-md"}>
              <option value="">No profile</option>
              {profiles.map((p) => <option key={p.id} value={p.id}>{p.playerName}</option>)}
            </select>
          </div>
        )}

        {(kind === "team" || adminQuickAdd) && <div>{/* teams only (Neil 2026-12-17) */}
          <label htmlFor="originalPostUrl" className={labelCls}>{adminQuickAdd ? "Facebook or original post link" : "Facebook or original post link (optional)"}</label>
          <input id="originalPostUrl" type="url" value={form.originalPostUrl} onChange={set("originalPostUrl")} className={field}
            placeholder="Paste a Facebook or other public post link"
            aria-invalid={!!fieldErrors.originalPostUrl} aria-describedby={fieldErrors.originalPostUrl ? "originalPostUrl-err" : undefined} />
          {fieldErrors.originalPostUrl && <p id="originalPostUrl-err" className="mt-1 text-sm text-accent">{fieldErrors.originalPostUrl}</p>}
        </div>}
        {kind === "team" && <div>{/* shown under Original post (Neil 2026-12-17) */}
          <label htmlFor="websiteUrl" className={labelCls}>Team or club website (optional)</label>
          <input id="websiteUrl" value={form.websiteUrl} onChange={set("websiteUrl")} className={field} placeholder="www.yourteam.com" />
        </div>}


        {adminQuickAdd && (
          <div>
            <label className="flex items-start gap-3 text-[15px] text-primary">
              <input type="checkbox" checked={permission} onChange={(e) => setPermission(e.target.checked)} className="mt-1 h-4 w-4" />
              <span>I have the poster&apos;s permission to add this listing for them.</span>
            </label>
            {fieldErrors.permission && <p className="mt-1 text-sm text-accent">{fieldErrors.permission}</p>}
          </div>
        )}


        {error && <p role="alert" className="text-accent text-[15px] font-medium">{error}</p>}

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={submitting} className="w-full sm:w-auto rounded-lg bg-accent px-11 py-3.5 text-xl font-bold text-white hover:bg-accent-hover transition-colors disabled:opacity-50">
            {submitting ? "Publishing..." : "Publish listing"}
          </button>
        </div>
      </form>
    </MgpPage>
  );
}
