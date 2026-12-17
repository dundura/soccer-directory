"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { OriginalPostLink } from "./mgp-ui";
import { timeAgo, type QuickPost } from "@/lib/quick-posts-shared";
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
