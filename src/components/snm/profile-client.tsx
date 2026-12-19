"use client";
// Club and team profile: owner tools and inline contact panels (2026-12 profile design).
// Owner tools appear only after /api/listing-access confirms, on the server, that the signed-in
// user owns the listing or is an admin. Contact panels send through the existing /api/contact
// delivery (honeypot, timing check, Turnstile) and keep the typed draft until a confirmed send.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from "react";
import { useSession } from "next-auth/react";
import { Turnstile } from "@/components/turnstile";
import { ManageListingButton } from "@/components/manage-listing-button";
import { Icon } from "./icon";

/* ── Owner access (server-checked) ─────────────────────────────── */

const accessCache = new Map<string, Promise<boolean>>();

export function useCanManage(listingType: string, listingId: string): boolean {
  const { data: session, status } = useSession();
  const [can, setCan] = useState(false);
  const userId = session?.user?.id;
  useEffect(() => {
    if (status !== "authenticated" || !userId) { setCan(false); return; }
    const key = `${userId}:${listingType}:${listingId}`;
    let p = accessCache.get(key);
    if (!p) {
      p = fetch(`/api/listing-access?type=${encodeURIComponent(listingType)}&id=${encodeURIComponent(listingId)}`, { cache: "no-store" })
        .then((r) => r.json()).then((d) => d?.canManage === true).catch(() => false);
      accessCache.set(key, p);
    }
    let live = true;
    p.then((v) => { if (live) setCan(v); });
    return () => { live = false; };
  }, [status, userId, listingType, listingId]);
  return can;
}

export function OwnerOnly({ listingType, listingId, children }: { listingType: string; listingId: string; children: ReactNode }) {
  return useCanManage(listingType, listingId) ? <>{children}</> : null;
}

export function OwnerBar({ listingType, listingId, slug, name, ownerId }: { listingType: "club" | "team"; listingId: string; slug: string; name: string; ownerId: string | null }) {
  const can = useCanManage(listingType, listingId);
  if (!can) return null;
  const q = `type=${listingType}&id=${encodeURIComponent(listingId)}&slug=${encodeURIComponent(slug)}`;
  const edit = `/dashboard?editType=${listingType}&editId=${encodeURIComponent(listingId)}`;
  return (
    <div className="sp-owner">
      <div className="sn-wrap">
        <strong>Owner tools</strong>
        <a href={edit}><Icon name="pencil" size={17} />Edit profile</a>
        <a href={`/event/new?${q}`}><Icon name="calendar-days" size={17} />Add event</a>
        <a href={`/posts/new?${q}&name=${encodeURIComponent(name)}`}><Icon name="plus" size={17} />Create post</a>
        <a href={edit}><Icon name="camera" size={17} />Photos &amp; video</a>
        <ManageListingButton ownerId={ownerId} listingType={listingType} listingId={listingId} listingSlug={slug} menuOnly />
      </div>
    </div>
  );
}

/* ── Contact panels ────────────────────────────────────────────── */

type Hub = { open: Record<string, boolean>; toggle: (id: string, force?: boolean) => void };
const ContactHub = createContext<Hub | null>(null);

export function ContactProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const toggle = useCallback((id: string, force?: boolean) => setOpen((o) => ({ ...o, [id]: force ?? !o[id] })), []);
  const value = useMemo(() => ({ open, toggle }), [open, toggle]);
  return <ContactHub.Provider value={value}>{children}</ContactHub.Provider>;
}

/** Opens a contact panel. `scroll` brings the panel into view (used by the hero button). */
export function ContactButton({ panel, className, children, scroll, icon = "chevron" }: { panel: string; className?: string; children: ReactNode; scroll?: boolean; icon?: "chevron" | "down" | "none" }) {
  const hub = useContext(ContactHub);
  const expanded = !!hub?.open[panel];
  return (
    <button
      type="button"
      className={className}
      aria-controls={panel}
      aria-expanded={expanded}
      onClick={() => {
        if (scroll) {
          hub?.toggle(panel, true);
          setTimeout(() => {
            const el = document.getElementById(panel);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
            el?.querySelector<HTMLInputElement>("input[name=name]")?.focus({ preventScroll: true });
          }, 60);
        } else hub?.toggle(panel);
      }}
    >
      {children}
      {icon === "chevron" && <Icon name="chevron-down" size={16} className={`sp-chev ${expanded ? "sp-up" : ""}`} />}
      {icon === "down" && <Icon name="arrow-right" size={18} className="rotate-90" />}
    </button>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ContactPanel({ id, listingType, slug, recipient, eventTitle, subline }: {
  id: string; listingType: "club" | "team"; slug: string; recipient: string; eventTitle?: string; subline?: string;
}) {
  const hub = useContext(ContactHub);
  const open = !!hub?.open[id];
  const [seen, setSeen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "", website: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const loadedAt = useRef(Date.now());

  useEffect(() => { if (open) setSeen(true); }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = form.name.trim(), email = form.email.trim(), message = form.message.trim();
    if (!name || !email || !message) { setState("error"); setError("Please fill in your name, email and message."); return; }
    if (!EMAIL_RE.test(email)) { setState("error"); setError("Please enter a valid email address."); return; }
    setState("sending"); setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: listingType, slug, senderName: name, senderEmail: email, message,
          website: form.website, _t: loadedAt.current, captchaToken: token,
          ...(eventTitle ? { eventTitle } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success !== true) throw new Error(json?.error || "Your message could not be sent.");
      setState("sent");
      setForm({ name: "", email: "", message: "", website: "" });
    } catch (err) {
      // Keep the draft so the parent can try again.
      setState("error");
      setError(`${err instanceof Error ? err.message : "Your message could not be sent."} Your message is still here; please try again.`);
    }
  }

  const headingId = `${id}-heading`;
  return (
    <section className="sp-panel" id={id} aria-labelledby={headingId} hidden={!open}>
      <div className="sp-contact">
        <div className="sp-contactintro">
          <h2 id={headingId}>Contact {recipient}</h2>
          {subline && <p>{subline}</p>}
        </div>
        {state === "sent" ? (
          <div className="sp-sent" role="status">
            <strong>Message sent.</strong> {recipient} will reply to your email.
            <button type="button" className="sp-link" onClick={() => setState("idle")}>Send another message</button>
          </div>
        ) : (
          <form className="sp-form" onSubmit={submit} noValidate>
            <label>Your name <b aria-hidden="true">*</b>
              <input name="name" required maxLength={120} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label>Your email <b aria-hidden="true">*</b>
              <input name="email" type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="sp-wide">Message <b aria-hidden="true">*</b>
              <textarea name="message" rows={4} required maxLength={3000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </label>
            {/* Honeypot: people never see or fill this */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sp-hp" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            {seen && <div className="sp-wide"><Turnstile onSuccess={setToken} onError={() => setToken("")} /></div>}
            <div className="sp-wide sp-formrow">
              <button type="submit" className="sn-btn" disabled={state === "sending"}>
                {state === "sending" ? "Sending…" : "Send message"} <Icon name="mail" size={17} />
              </button>
              {state === "error" && <p className="sp-error" role="alert">{error}</p>}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

/* ── "View N more events" ──────────────────────────────────────── */

export function MoreEvents({ count, children }: { count: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Always in the page (search engines, kept contact drafts); shown on demand. */}
      <div hidden={!open}>{children}</div>
      <button type="button" className="sp-more" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Show fewer events" : `View ${count} more ${count === 1 ? "event" : "events"}`}
        <Icon name="chevron-down" size={18} className={`sp-chev ${open ? "sp-up" : ""}`} />
      </button>
    </>
  );
}

/* ── Images with an optional decorative fallback ───────────────── */

/** Shows `src`; if it fails to load, swaps once to `fallback` (opted-in Soccer Near Me artwork)
 *  or, without one, removes its frame so the hero falls back to the compact navy layout. */
export function ArtImg({ src, fallback, alt = "", className, style, priority }: {
  src: string; fallback?: string; alt?: string; className?: string; style?: CSSProperties; priority?: boolean;
}) {
  const [current, setCurrent] = useState(src);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { setCurrent(src); setFailed(false); }, [src]);
  function fail(img: HTMLImageElement) {
    if (fallback && img.getAttribute("src") !== fallback) { setCurrent(fallback); return; }
    const frame = img.parentElement;
    frame?.closest(".sp-hero")?.classList.add(frame.classList.contains("sp-heroimg") ? "sp-nophoto" : "sp-nomark");
    if (frame) frame.style.display = "none";
    setFailed(true);
  }
  // A server-rendered image can fail before hydration, when onError is not attached yet.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) fail(img);
  }, [current]);
  if (failed) return null;
  return (
    <img
      ref={ref}
      src={current}
      alt={current === fallback ? "" : alt}
      className={className}
      style={current === fallback ? undefined : style}
      fetchPriority={priority ? "high" : undefined}
      loading={priority ? undefined : "lazy"}
      onError={(e: SyntheticEvent<HTMLImageElement>) => fail(e.currentTarget)}
    />
  );
}


/** Owner-only: hide the About video (their own or the Anytime default). Saves an empty video
 *  link, which the profile treats as "no video"; adding a video again in Edit listing brings it back. */
export function HideVideoButton({ listingType, listingId }: { listingType: string; listingId: string }) {
  const can = useCanManage(listingType, listingId);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!can) return null;
  async function hide() {
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/listings/inline", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: listingType, id: listingId, field: "videoUrl", value: "" }),
      });
      if (!res.ok) throw new Error();
      window.location.reload();
    } catch { setErr("Couldn't hide the video. Please try again."); setBusy(false); }
  }
  return (
    <span className="sp-hidevideo">
      <button type="button" className="sp-ownerlink" onClick={hide} disabled={busy}>{busy ? "Hiding…" : "Hide video"}</button>
      {err && <small role="alert">{err}</small>}
    </span>
  );
}
