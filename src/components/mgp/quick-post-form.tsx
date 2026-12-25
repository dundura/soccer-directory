"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { MgpPage } from "./mgp-ui";
import { CharCount } from "@/components/char-count";
import { AGE_GROUPS, GENDERS, US_STATE_CODES, US_STATE_NAMES } from "@/lib/guest-community";
import { QUICK_POST_KINDS, QUICK_POST_MAX, QUICK_POST_SOCIAL_MAX, type QuickPost, type QuickPostKind } from "@/lib/quick-posts-shared";
import { checkOptionalHttpUrl } from "@/lib/safe-url";

const field = "w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-[15px] text-primary placeholder:text-gray-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const label = "block text-[15px] font-bold text-primary mb-1.5";
const chipCls = (on: boolean) => `rounded-full border-2 px-3 py-1 text-sm font-bold ${on ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-primary hover:border-primary"}`;

/** The one-box Quick Post form. edit = existing post; adminQuickAdd = add on someone's behalf. */
export function QuickPostForm({ edit, adminQuickAdd = false }: { edit?: QuickPost; adminQuickAdd?: boolean }) {
  const { status, data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const [kind, setKind] = useState<QuickPostKind | "">(edit?.kind || "");
  const [message, setMessage] = useState(edit?.message || "");
  const [states, setStates] = useState<string[]>(edit?.states || []);
  const [city, setCity] = useState(edit?.city || "");
  const [gender, setGender] = useState(edit?.gender || "");
  const [ages, setAges] = useState<string[]>(edit?.ages || []);
  const [eventDates, setEventDates] = useState(edit?.eventDates || "");
  const [teamName, setTeamName] = useState(edit?.teamName || "");
  const [link, setLink] = useState(edit?.originalPostUrl || "");
  const [videoUrl, setVideoUrl] = useState(edit?.videoUrl || "");
  const [social, setSocial] = useState<string[]>(edit?.socialLinks?.length ? edit.socialLinks : [""]);
  const [showLinks, setShowLinks] = useState(!!(edit && (edit.videoUrl || edit.socialLinks?.length)));
  const [permission, setPermission] = useState(false);
  const [more, setMore] = useState(!!(edit && (edit.ages.length || edit.gender || edit.eventDates || edit.teamName || edit.city)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (status === "loading") return <MgpPage><p className="py-20 text-center text-muted">Loading...</p></MgpPage>;
  if (status !== "authenticated") {
    return (
      <MgpPage>
        <h1 className="text-4xl font-bold text-primary">Write a Quick Post</h1>
        <p className="mt-3 text-lg text-primary">Sign in to post. It only takes a minute to create an account.</p>
        <a href="/dashboard" className="mt-6 inline-flex rounded-lg bg-accent px-8 py-3.5 text-[17px] font-bold text-white hover:bg-accent-hover">Sign in / Sign up</a>
      </MgpPage>
    );
  }
  if (adminQuickAdd && !isAdmin) {
    return <MgpPage><h1 className="text-3xl font-bold text-primary">Admins only</h1><p className="mt-3 text-lg text-primary">This page is for MyGuestPlayers admins.</p></MgpPage>;
  }

  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!kind) return setError("Choose: team looking for players, or player/parent looking for a team.");
    if (!message.trim()) return setError("Write your post.");
    if (states.length === 0) return setError("Pick at least one state.");
    if (!checkOptionalHttpUrl(link || null).ok) return setError("The Facebook link must be a full link starting with https://");
    if (adminQuickAdd && !link.trim()) return setError("Add the link to the original post.");
    if (adminQuickAdd && !permission) return setError("Confirm you have the poster's permission.");
    setBusy(true);
    const body = { kind, message, states, city, gender, ages, eventDates, teamName, originalPostUrl: link.trim() || null,
      videoUrl: videoUrl.trim() || null, socialLinks: social.map((s) => s.trim()).filter(Boolean),
      ...(edit ? { action: "edit" } : {}), ...(adminQuickAdd ? { addedByAdmin: true, permission } : {}) };
    const res = await fetch(edit ? `/api/quick-posts/${edit.id}` : "/api/quick-posts", {
      method: edit ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) { setBusy(false); return setError(json.error || "Could not save your post."); }
    // A new post goes onto the board, newest first, on its tab (Neil 2026-12-25). Edits go back to the post.
    window.location.href = edit ? `/quick-posts/${edit.id}` : `/browse?tab=${kind === "player" ? "players" : "teams"}&sort=recent&posted=${encodeURIComponent(json.id)}`;
  }

  return (
    <MgpPage>
      <a href="/browse" className="text-[15px] font-bold text-accent hover:underline">‹ All listings</a>
      <h1 className="mt-2 text-4xl sm:text-[44px] font-bold text-primary">{edit ? "Edit your Quick Post" : adminQuickAdd ? "Add a Quick Post for someone" : "Write a Quick Post"}</h1>
      {adminQuickAdd && <p className="mt-2 text-[16px] text-primary">Type it in from their post, with their permission. It shows as &quot;Added by MyGuestPlayers&quot; with a link to the original. Nothing is imported from Facebook.</p>}
      <form onSubmit={submit} className="mt-6 space-y-5">
        <fieldset>
          <legend className="text-lg font-bold text-primary mb-2.5">Who&apos;s posting? <span className="text-accent">*</span></legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(Object.keys(QUICK_POST_KINDS) as QuickPostKind[]).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
                className={`rounded-lg border-2 px-4 py-3.5 text-left text-[16px] font-bold ${kind === k ? "border-primary bg-primary text-white" : "border-gray-300 bg-white text-primary hover:border-primary"}`}>
                {QUICK_POST_KINDS[k]}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="qp-message" className={label}>Your post <span className="text-accent">*</span></label>
          <textarea id="qp-message" required rows={5} maxLength={QUICK_POST_MAX} value={message} onChange={(e) => setMessage(e.target.value)} className={field + " resize-y"} aria-describedby="qp-count"
            placeholder="e.g. Anyone have a female player, birth year 2009, 2010, or 2011 looking to play in Disney? We're adding a few players for the January 14-18, 2027 college showcase. Any position is welcome!" />
          <CharCount id="qp-count" n={message.length} max={QUICK_POST_MAX} />
        </div>

        <div>
          <label htmlFor="qp-state-add" className={label}>State(s) <span className="text-accent">*</span></label>
          {states.length > 0 && (
            <ul className="mb-2 flex flex-wrap gap-2">
              {states.map((s) => (
                <li key={s}><button type="button" onClick={() => setStates(states.filter((x) => x !== s))} className={chipCls(true)} aria-label={`Remove ${s}`}>{s} ×</button></li>
              ))}
            </ul>
          )}
          <select id="qp-state-add" value="" onChange={(e) => { if (e.target.value) setStates(toggle(states, e.target.value)); }} className={field + " sm:max-w-sm"}>
            <option value="">{states.length ? "Add another state" : "Select a state"}</option>
            {US_STATE_NAMES.filter((s) => !states.includes(s)).map((s) => <option key={s} value={s}>{s} ({US_STATE_CODES[s]})</option>)}
          </select>
          <p className="mt-1 text-sm text-muted">Pick every state you&apos;re open to, so people searching there find you.</p>
        </div>

        {more ? (
          <div className="space-y-4 rounded-lg border border-gray-200 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="qp-city" className={label}>City (optional)</label>
                <input id="qp-city" maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} className={field} />
              </div>
              <div>
                <label htmlFor="qp-gender" className={label}>Gender (optional)</label>
                <select id="qp-gender" value={gender} onChange={(e) => setGender(e.target.value)} className={field}>
                  <option value="">Any</option>
                  {GENDERS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="qp-dates" className={label}>Event dates (optional)</label>
                <input id="qp-dates" maxLength={80} value={eventDates} onChange={(e) => setEventDates(e.target.value)} className={field} placeholder="e.g. Jan 14-18, 2027" />
              </div>
            </div>
            <fieldset>
              <legend className={label}>Birth years or age groups (optional)</legend>
              <div className="flex flex-wrap gap-2">
                {AGE_GROUPS.filter((a) => !a.startsWith("U")).map((a) => <button key={a} type="button" aria-pressed={ages.includes(a)} onClick={() => setAges(toggle(ages, a))} className={chipCls(ages.includes(a))}>{a}</button>)}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {AGE_GROUPS.filter((a) => a.startsWith("U")).map((a) => <button key={a} type="button" aria-pressed={ages.includes(a)} onClick={() => setAges(toggle(ages, a))} className={chipCls(ages.includes(a))}>{a}</button>)}
              </div>
            </fieldset>
            <div className="sm:max-w-sm">
              <label htmlFor="qp-team" className={label}>Team or club (optional)</label>
              <input id="qp-team" maxLength={80} value={teamName} onChange={(e) => setTeamName(e.target.value)} className={field} />
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setMore(true)} className="text-[15px] font-bold text-accent hover:underline">+ Add city, gender, birth years, event dates or team (optional)</button>
        )}

        <div>
          <label htmlFor="qp-link" className={label}>{adminQuickAdd ? "Link to the original post" : "Link to your Facebook group post (optional)"}{adminQuickAdd && <span className="text-accent"> *</span>}</label>
          <input id="qp-link" type="url" value={link} onChange={(e) => setLink(e.target.value)} className={field} placeholder="https://www.facebook.com/groups/..." />
          <p className="mt-1 text-sm text-muted">Posted this in a Facebook group? Paste the link so people can see it.</p>
        </div>

        {showLinks ? (
          <div className="space-y-4">
            <div>
              <label htmlFor="qp-video" className={label}>Video link (optional)</label>
              <input id="qp-video" type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} className={field} placeholder="YouTube, Vimeo or other video link (https://...)" />
            </div>
            <fieldset>
              <legend className={label}>Social links (optional, up to {QUICK_POST_SOCIAL_MAX})</legend>
              <div className="space-y-2">
                {social.map((s, i) => (
                  <div key={i} className="flex gap-2">
                    <input type="url" aria-label={`Social link ${i + 1}`} value={s} onChange={(e) => setSocial(social.map((x, j) => (j === i ? e.target.value : x)))}
                      className={field} placeholder="https://www.instagram.com/yourclub" />
                    {social.length > 1 && (
                      <button type="button" onClick={() => setSocial(social.filter((_, j) => j !== i))} aria-label={`Remove social link ${i + 1}`}
                        className="shrink-0 rounded-lg border-2 border-gray-200 px-3 text-primary hover:border-primary">×</button>
                    )}
                  </div>
                ))}
              </div>
              {social.length < QUICK_POST_SOCIAL_MAX && (
                <button type="button" onClick={() => setSocial([...social, ""])} className="mt-2 text-[15px] font-bold text-accent hover:underline">+ Add another social link</button>
              )}
              <p className="mt-1 text-sm text-muted">Instagram, Facebook, TikTok, YouTube, X or your website.</p>
            </fieldset>
          </div>
        ) : (
          <button type="button" onClick={() => setShowLinks(true)} className="text-[15px] font-bold text-accent hover:underline">+ Add a video or social links (optional)</button>
        )}

        {adminQuickAdd && (
          <label className="flex items-start gap-3 text-[15px] text-primary">
            <input type="checkbox" checked={permission} onChange={(e) => setPermission(e.target.checked)} className="mt-1 h-4 w-4" />
            <span>I have the poster&apos;s permission to add this for them.</span>
          </label>
        )}

        <p className="text-[15px] text-muted">Contact goes through MyGuestPlayers. Messages about youth players go to a parent or guardian. Your email and phone are never shown.</p>
        {error && <p role="alert" className="text-[15px] font-bold text-accent">{error}</p>}
        <div className="flex justify-end">
          <button type="submit" disabled={busy} className="w-full sm:w-auto rounded-lg bg-accent px-11 py-3.5 text-xl font-bold text-white hover:bg-accent-hover disabled:opacity-50">
            {busy ? "Saving..." : edit ? "Save changes" : "Post it"}
          </button>
        </div>
        {!edit && <p className="text-right text-sm text-muted">Posts stay up for 30 days, or until the event ends.</p>}
      </form>
    </MgpPage>
  );
}
