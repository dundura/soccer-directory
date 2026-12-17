"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { OriginalPostLink } from "./mgp-ui";
import { socialSite, timeAgo, type QuickPost, type SocialSite } from "@/lib/quick-posts-shared";
import { GENDERS, US_STATE_CODES, US_STATE_NAMES } from "@/lib/guest-community";

const SAFETY = "Contact goes through MyGuestPlayers. Messages about youth players go to a parent or guardian.";
const field = "w-full rounded-md border-2 border-gray-200 bg-white px-3 py-2.5 text-[15px] text-primary focus:outline-none focus:border-primary";
const smallBtn = "rounded-lg border-2 border-gray-200 px-3 py-1.5 text-sm font-bold text-primary hover:border-primary disabled:opacity-50";

function KindTag({ kind }: { kind: QuickPost["kind"] }) {
  return kind === "team" ? (
    <span className="inline-flex rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">Team</span>
  ) : (
    <span className="inline-flex rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">Player/Parent</span>
  );
}

const stateCodes = (states: string[]) => states.map((s) => US_STATE_CODES[s] || s).join(", ");

export function quickPostMeta(p: QuickPost): string[] {
  return [
    [p.city, stateCodes(p.states)].filter(Boolean).join(", "),
    [p.ages.join(", "), p.gender].filter(Boolean).join(" "),
    p.eventDates || "",
  ].filter(Boolean);
}

function Ago({ when }: { when: string }) {
  const [text, setText] = useState("");
  useEffect(() => setText(timeAgo(when)), [when]);
  return <span suppressHydrationWarning>{text || " "}</span>;
}

function ContactForm({ post, onDone }: { post: QuickPost; onDone: () => void }) {
  const { data: session, status } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (session?.user) { setName((n) => n || session.user?.name || ""); setEmail((e) => e || session.user?.email || ""); }
  }, [session]);

  if (status !== "authenticated") {
    return (
      <div className="mt-4 rounded-lg bg-[#F5F7FA] p-4 text-[15px] text-primary">
        Please <a href="/dashboard" className="font-bold text-accent hover:underline">sign in</a> to contact this poster. It keeps spam out.
      </div>
    );
  }
  if (sent) return <p role="status" className="mt-4 rounded-lg bg-green-50 p-4 text-[15px] font-bold text-primary">Message sent. They&apos;ll reply to you by email.</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    const res = await fetch(`/api/quick-posts/${post.id}/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, message, website }) });
    setBusy(false);
    if (res.ok) { setSent(true); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not send your message.");
  }
  const id = `qp-${post.id}`;
  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-lg bg-[#F5F7FA] p-4" aria-label="Contact the poster">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-name`} className="block text-sm font-bold text-primary mb-1">Your name</label>
          <input id={`${id}-name`} required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className="block text-sm font-bold text-primary mb-1">Your email</label>
          <input id={`${id}-email`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} autoComplete="email" />
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-msg`} className="block text-sm font-bold text-primary mb-1">Message</label>
        <textarea id={`${id}-msg`} required rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} className={field + " resize-y"} />
      </div>
      <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden="true" />
      <p className="text-sm text-muted">{SAFETY} The poster gets your message by email and replies to you directly.</p>
      {error && <p role="alert" className="text-sm font-bold text-accent">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="rounded-lg bg-accent px-5 py-2.5 text-[15px] font-bold text-white hover:bg-accent-hover disabled:opacity-60">{busy ? "Sending..." : "Send message"}</button>
        <button type="button" onClick={onDone} className={smallBtn}>Cancel</button>
      </div>
    </form>
  );
}

function OwnerControls({ post }: { post: QuickPost }) {
  const { data: session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  if (!session?.user?.id || (session.user.id !== post.userId && !isAdmin)) return null;
  async function call(method: "PATCH" | "DELETE", body?: object) {
    setBusy(true); setError("");
    const res = await fetch(`/api/quick-posts/${post.id}`, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    if (res.ok) { window.location.reload(); return; }
    setError((await res.json().catch(() => ({}))).error || "Could not update the post."); setBusy(false);
  }
  return (
    <div className="mt-4 border-t border-gray-200 pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold text-muted mr-1">{session.user.id === post.userId ? "Your post:" : "Admin:"}</span>
        <a href={`/quick-posts/${post.id}/edit`} className={smallBtn}>Edit</a>
        <button type="button" disabled={busy} onClick={() => call("PATCH", { action: "fill", filled: !post.filledAt })} className={smallBtn}>
          {post.filledAt ? "Reopen" : "Mark filled"}
        </button>
        <button type="button" disabled={busy} onClick={() => { if (confirm("Delete this Quick Post? This can't be undone.")) call("DELETE"); }} className={smallBtn + " text-accent"}>Delete</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-bold text-accent">{error}</p>}
    </div>
  );
}

/** One Quick Post card. compact = homepage teaser (no contact or owner controls). */
/** Small brand-neutral icons (navy, single colour). */
function SocialIcon({ site }: { site: SocialSite }) {
  const c = "h-5 w-5";
  switch (site) {
    case "instagram":
      return <svg aria-hidden="true" className={c} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>;
    case "facebook":
      return <svg aria-hidden="true" className={c} viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.5l.5-3h-3V8.6c0-.9.3-1.6 1.6-1.6h1.5V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.4H8v3h2.5V21h3z" /></svg>;
    case "tiktok":
      return <svg aria-hidden="true" className={c} viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 3c.3 2.1 1.6 3.6 3.5 3.8v3c-1.3 0-2.5-.4-3.5-1v6.4a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.7 2.4V3h3z" /></svg>;
    case "youtube":
      return <svg aria-hidden="true" className={c} viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" /></svg>;
    case "x":
      return <svg aria-hidden="true" className={c} viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3l-6.6 7.6L22 21h-6.1l-4.8-6.3L5.6 21h-3l7.1-8.1L2.2 3h6.2l4.3 5.7L17.8 3zm-1 16.2h1.7L7.3 4.7H5.5l11.3 14.5z" /></svg>;
    default:
      return <svg aria-hidden="true" className={c} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>;
  }
}

/** Video link + social icons. Renders nothing when the post has neither. */
export function QuickPostLinks({ post }: { post: QuickPost }) {
  const social = post.socialLinks || [];
  if (!post.videoUrl && social.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      {post.videoUrl && (
        <a href={post.videoUrl} target="_blank" rel="noopener nofollow ugc" className="inline-flex items-center gap-1.5 rounded-lg border-2 border-primary px-3 py-1.5 text-[15px] font-bold text-primary hover:bg-primary hover:text-white">
          <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          Watch video
        </a>
      )}
      {social.map((url) => {
        const { site, label } = socialSite(url);
        return (
          <a key={url} href={url} target="_blank" rel="noopener nofollow ugc" aria-label={label} title={label}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 text-primary hover:border-primary hover:bg-primary hover:text-white">
            <SocialIcon site={site} />
          </a>
        );
      })}
    </div>
  );
}

export function QuickPostCard({ post, compact = false, linkTitle = true }: { post: QuickPost; compact?: boolean; linkTitle?: boolean }) {
  const [contactOpen, setContactOpen] = useState(false);
  const expired = new Date(post.expiresAt) <= new Date();
  const closed = !!post.filledAt || expired;
  const who = post.addedByAdmin ? "Added by MyGuestPlayers" : [post.posterFirstName, post.teamName].filter(Boolean).join(" · ");
  return (
    <article id={`qp-${post.id}`} className="scroll-mt-24 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <KindTag kind={post.kind} />
        {post.filledAt && <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold text-gray-700">Filled</span>}
        {!post.filledAt && expired && <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold text-gray-700">Expired</span>}
        <span>Posted <Ago when={post.createdAt} /></span>
      </div>
      <p className={`mt-2.5 whitespace-pre-line text-primary ${compact ? "text-[15px] line-clamp-4" : "text-[16px] sm:text-[17px]"}`}>
        {linkTitle && compact ? <a href={`/quick-posts/${post.id}`} className="hover:underline">{post.message}</a> : post.message}
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-primary/80">
        {quickPostMeta(post).map((m) => <li key={m}>{m}</li>)}
      </ul>
      <QuickPostLinks post={post} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-primary">
          {who && <span className="font-bold">{who}</span>}
          {post.contactCount > 0 && <span className="ml-2 text-muted">{post.contactCount === 1 ? "1 person reached out" : `${post.contactCount} people reached out`}</span>}
        </div>
        <div className="flex items-center gap-4 text-[15px] font-bold">
          <OriginalPostLink url={post.originalPostUrl} />
          {!compact && !closed && !contactOpen && (
            <button type="button" onClick={() => setContactOpen(true)} className="rounded-lg bg-accent px-5 py-2 text-white hover:bg-accent-hover">Contact</button>
          )}
          {compact && <a href={`/quick-posts/${post.id}`} className="text-accent hover:underline">View</a>}
        </div>
      </div>
      {!compact && contactOpen && <ContactForm post={post} onDone={() => setContactOpen(false)} />}
      {!compact && <OwnerControls post={post} />}
    </article>
  );
}

/** The board: filters (type, state, gender) over the live posts, newest first. */
export function QuickPostBoard({ posts }: { posts: QuickPost[] }) {
  const [kind, setKind] = useState<"" | "team" | "player">("");
  const [state, setState] = useState("");
  const [gender, setGender] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const k = q.get("type"); if (k === "team" || k === "player") setKind(k);
    if (q.get("state")) setState(q.get("state")!);
    if (q.get("gender")) setGender(q.get("gender")!);
  }, []);
  const shown = useMemo(() => posts.filter((p) =>
    (!kind || p.kind === kind) && (!state || p.states.includes(state)) && (!gender || !p.gender || p.gender === gender || p.gender === "Coed")), [posts, kind, state, gender]);
  const usedStates = useMemo(() => US_STATE_NAMES.filter((s) => posts.some((p) => p.states.includes(s))), [posts]);
  const tab = (v: typeof kind, label: string) => (
    <button key={label} type="button" aria-pressed={kind === v} onClick={() => setKind(v)}
      className={`rounded-full px-4 py-2 text-sm font-bold ${kind === v ? "bg-primary text-white" : "bg-white text-primary border-2 border-gray-200 hover:border-primary"}`}>{label}</button>
  );
  return (
    <div>
      <div className="flex flex-col lg:flex-row lg:items-end gap-3 lg:gap-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
          {tab("", "All")}{tab("team", "Teams")}{tab("player", "Players & Parents")}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:ml-auto lg:w-[420px]">
          <div>
            <label htmlFor="qp-state" className="block text-sm font-bold text-primary mb-1">State</label>
            <select id="qp-state" value={state} onChange={(e) => setState(e.target.value)} className={field}>
              <option value="">All states</option>
              {usedStates.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="qp-gender" className="block text-sm font-bold text-primary mb-1">Gender</label>
            <select id="qp-gender" value={gender} onChange={(e) => setGender(e.target.value)} className={field}>
              <option value="">Any</option>
              {GENDERS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
        </div>
      </div>
      <p className="mt-4 text-sm text-muted" aria-live="polite">{shown.length === 1 ? "1 post" : `${shown.length} posts`}</p>
      <div className="mt-3 space-y-4">
        {shown.map((p) => <QuickPostCard key={p.id} post={p} />)}
        {shown.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-primary">
            <p className="text-lg font-bold">No Quick Posts match yet.</p>
            <p className="mt-1 text-[15px]">Be the first: it takes a minute. <a href="/quick-posts/new" className="font-bold text-accent hover:underline">Write a Quick Post</a></p>
          </div>
        )}
      </div>
    </div>
  );
}

/** "Your Quick Posts" for signed-in posters (includes filled and expired posts so they can reopen or delete). */
export function MyQuickPosts() {
  const { status } = useSession();
  const [posts, setPosts] = useState<QuickPost[]>([]);
  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/quick-posts/mine").then((r) => r.json()).then((j) => setPosts(j.posts || [])).catch(() => {});
  }, [status]);
  if (posts.length === 0) return null;
  return (
    <details className="mb-6 rounded-xl border border-[#E2E8F0] bg-white p-4">
      <summary className="cursor-pointer text-[16px] font-bold text-primary">Your Quick Posts ({posts.length})</summary>
      <div className="mt-3 space-y-3">{posts.map((p) => <QuickPostCard key={p.id} post={p} />)}</div>
    </details>
  );
}
