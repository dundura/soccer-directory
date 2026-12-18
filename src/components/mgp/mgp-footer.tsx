"use client";
// MyGuestPlayers footer (Neil 2026-12-18): site guide links + a short contact form that emails Neil.
import { Suspense, useEffect, useRef, useState } from "react";
import { AlertSignup } from "./alert-signup";

const MGP_ASSETS = "/myguestplayers-assets";

const COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Find",
    links: [
      { label: "Find a team", href: "/browse?tab=teams" },
      { label: "Find guest players", href: "/browse?tab=players" },
      { label: "Search all listings", href: "/browse" },
      { label: "Tryouts", href: "/tryouts" },
      { label: "Quick Posts", href: "/quick-posts" },
      { label: "Get listing alerts", href: "#alerts" },
    ],
  },
  {
    heading: "Post",
    links: [
      { label: "Post a listing", href: "/guest-play/posts/new" },
      { label: "Post a Quick Post", href: "/quick-posts/new" },
      { label: "My account", href: "/dashboard" },
    ],
  },
  {
    heading: "Learn",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "What is a guest player?", href: "/blog/what-is-a-guest-player-youth-soccer" },
      { label: "How to find a guest spot", href: "/blog/how-to-find-a-guest-player-spot" },
      { label: "Guest player paperwork", href: "/blog/guest-player-paperwork-checklist" },
      { label: "A coach's guide to guest players", href: "/blog/coaches-guide-to-guest-players" },
      { label: "7 best training apps", href: "/blog/best-soccer-training-apps-2027" },
    ],
  },
];

function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await fetch("/api/guest-play/help", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, question: message, website, page: window.location.pathname + " (footer contact form)" }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setError(j.error || "Could not send. Please try again."); return; }
    setSent(true); setMessage("");
  }

  if (sent) return <p className="rounded-lg bg-white/10 p-4 text-[15px] text-white">Thanks! We got your message and usually reply within 24 hours.</p>;

  const field = "w-full rounded-lg border border-white/20 bg-white px-3 py-2 text-[15px] text-primary placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-accent";
  return (
    <form onSubmit={send} className="space-y-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <input aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        <input aria-label="Your email" type="email" required placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </div>
      <textarea aria-label="Message" required rows={3} placeholder="How can we help?" value={message} onChange={(e) => setMessage(e.target.value)} className={field} />
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" />
      {error && <p className="text-[14px] text-[#FFB4B8]">{error}</p>}
      <button type="submit" disabled={busy} className="rounded-lg bg-accent px-6 py-2.5 text-[15px] font-bold text-white hover:bg-accent-hover disabled:opacity-60">
        {busy ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}

export function MgpSiteFooter() {
  // Listing pages have their own alerts box higher up: then the footer one steps aside.
  const alertsRef = useRef<HTMLDivElement>(null);
  const [pageHasAlerts, setPageHasAlerts] = useState(false);
  useEffect(() => {
    const own = alertsRef.current;
    setPageHasAlerts([...document.querySelectorAll("#alerts")].some((el) => !own?.contains(el)));
  }, []);
  return (
    <footer className="mt-10 bg-[#0F3154] text-white">
      {/* Listing alerts live in the footer (Neil 2026-12-18); confirm/unsubscribe links land on #alerts. */}
      <div ref={alertsRef} className={`mx-auto max-w-[1480px] px-4 pt-8 sm:px-6 lg:px-10 ${pageHasAlerts ? "hidden" : ""}`}>
        <div className="rounded-xl ring-1 ring-white/20">
          <Suspense fallback={null}><AlertSignup /></Suspense>
        </div>
      </div>
      <div className="mx-auto grid max-w-[1480px] gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1fr_1fr_1.6fr] lg:px-10">
        {COLUMNS.map((c) => (
          <nav key={c.heading} aria-label={c.heading}>
            <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-white/60">{c.heading}</h2>
            <ul className="mt-3 space-y-2">
              {c.links.map((l) => (
                <li key={l.href}><a href={l.href} className="text-[15px] text-white hover:text-[#FFB4B8] hover:underline">{l.label}</a></li>
              ))}
            </ul>
          </nav>
        ))}
        <div id="contact">
          <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-white/60">Contact us</h2>
          <p className="mt-3 mb-3 text-[15px] text-white/85">Questions about a listing or the site? Send us a note.</p>
          <ContactForm />
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1480px] flex-col items-center justify-between gap-2 px-4 py-4 text-[13px] text-white/60 sm:flex-row sm:px-6 lg:px-10">
          <img src={`${MGP_ASSETS}/brand/wordmark-exact.png`} alt="MyGuestPlayers" width={1635} height={245} className="h-5 w-auto brightness-0 invert opacity-80" />
          <span>© {new Date().getFullYear()} MyGuestPlayers</span>
        </div>
      </div>
    </footer>
  );
}
