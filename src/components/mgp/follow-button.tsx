"use client";

// "Notify me of future events": follow a team/club listing.
// Signed in: one click. Signed out: a short email box (double opt-in by email).
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

// One status request for all buttons on the page (the board has many).
let pending: Set<string> | null = null;
let waiters: ((following: Set<string>) => void)[] = [];
async function flush() {
  const ids = [...(pending || [])];
  const ws = waiters;
  pending = null;
  waiters = [];
  let following = new Set<string>();
  try {
    const r = await fetch(`/api/guest-play/follow?ids=${ids.map(encodeURIComponent).join(",")}`);
    following = new Set((await r.json()).following || []);
  } catch { /* shown as not following */ }
  ws.forEach((w) => w(following));
}
function isFollowing(id: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!pending) { pending = new Set(); setTimeout(flush, 0); }
    pending.add(id);
    waiters.push((set) => resolve(set.has(id)));
  });
}

export function FollowButton({ listingId, clubName, size = "md", tone = "dark", signedOutHref }: {
  listingId: string;
  clubName: string;
  size?: "md" | "sm";
  /** light = on the navy card. */
  tone?: "light" | "dark";
  /** Small buttons: where signed-out visitors go for the email box (the listing page). */
  signedOutHref?: string;
}) {
  const { status } = useSession();
  const [following, setFollowing] = useState(false);
  const [boxOpen, setBoxOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (status !== "authenticated") return;
    let live = true;
    isFollowing(listingId).then((f) => live && setFollowing(f));
    return () => { live = false; };
  }, [status, listingId]);

  async function call(method: "POST" | "DELETE", body: Record<string, string>) {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/guest-play/follow", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ listingId, ...body }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Something went wrong.");
      return j as { confirmed?: boolean };
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  const light = tone === "light";
  const sm = size === "sm";
  const btn = sm
    ? "rounded-full border border-primary/30 px-3 py-1 text-[13px] font-bold text-primary hover:border-accent hover:text-accent whitespace-nowrap"
    // Same size as the red "Request to play" button (MgpButton): 2px border + py-[12px] = py-3.5.
    : light
      ? "inline-flex w-full items-center justify-center rounded-lg border-2 border-white px-6 py-[12px] text-base sm:text-[17px] font-bold whitespace-nowrap text-white hover:bg-white hover:text-primary transition-colors"
      : "inline-flex w-full sm:w-[320px] items-center justify-center rounded-lg border-2 border-primary px-6 py-[12px] text-base sm:text-[17px] font-bold whitespace-nowrap text-primary hover:bg-primary hover:text-white transition-colors";
  const textCls = light ? "text-white" : "text-primary";
  const label = sm ? "Follow" : "Notify me of future events";

  if (following) {
    return (
      <p className={`${sm ? "text-[13px]" : "text-[16px]"} font-bold ${textCls} whitespace-nowrap`} data-follow-state="following">
        Following ✓ ·{" "}
        <button type="button" disabled={busy} className={`underline ${light ? "text-white/80 hover:text-white" : "text-accent"}`} onClick={async () => { if (await call("DELETE", {})) setFollowing(false); }} aria-label={`Unfollow ${clubName}`}>
          Unfollow
        </button>
      </p>
    );
  }
  if (msg) return <p className={`text-[15px] ${textCls}`} role="status">{msg}</p>;

  if (status !== "authenticated" && sm && signedOutHref) {
    return <a href={signedOutHref} className={btn} aria-label={`Get emails when ${clubName} adds events`}>{label}</a>;
  }

  return (
    <div className={sm ? "" : "w-full"}>
      {!boxOpen && (
        <button
          type="button"
          className={btn}
          disabled={busy || status === "loading"}
          aria-label={sm ? `Follow ${clubName}: get emails when it adds events` : undefined}
          onClick={async () => {
            if (status !== "authenticated") { setBoxOpen(true); return; }
            if (await call("POST", {})) setFollowing(true);
          }}
        >
          {label}
        </button>
      )}
      {boxOpen && (
        <form
          className="flex flex-col gap-2 w-full"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await call("POST", { email });
            if (r) setMsg(r.confirmed ? `You'll get an email when ${clubName} adds an event.` : "Check your email and tap the link to confirm.");
          }}
        >
          <label htmlFor={`follow-email-${listingId}`} className={`text-[15px] font-bold ${textCls}`}>Get an email when {clubName} adds an event</label>
          <div className="flex gap-2">
            <input id={`follow-email-${listingId}`} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com"
              className="min-w-0 flex-1 rounded-lg border border-border bg-white px-3 py-2 text-[15px] text-primary focus:outline-none focus:ring-2 focus:ring-accent/30" />
            <button type="submit" disabled={busy} className="rounded-lg bg-accent px-4 py-2 text-[15px] font-bold text-white hover:bg-accent-hover">Notify me</button>
          </div>
          <p className={`text-[13px] ${light ? "text-white/70" : "text-muted"}`}>We&apos;ll email you a link to confirm. Unsubscribe any time.</p>
        </form>
      )}
      {err && <p role="alert" className={`mt-1 text-[14px] font-semibold ${light ? "text-white" : "text-accent"}`}>{err}</p>}
    </div>
  );
}
