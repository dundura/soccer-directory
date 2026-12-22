"use client";
// MyGuestPlayers footer (Neil 2026-12-18; redesign look 2026-12-19): alerts, site guide links and a short contact form that emails Neil.
import { Suspense, useEffect, useRef, useState } from "react";
import { AlertSignup } from "./alert-signup";
import { MgpBrand } from "./mgp-header";


const COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Explore",
    links: [
      { label: "Find opportunities", href: "/browse?tab=teams" },
      { label: "Find guest players", href: "/browse?tab=players" },
      { label: "Search all listings", href: "/browse" },
      { label: "Tryouts", href: "/tryouts" },
      { label: "Tournaments", href: "/tournaments" },
      { label: "Futsal", href: "/futsal" },
      { label: "Quick Posts", href: "/quick-posts" },
      { label: "Get listing alerts", href: "#alerts" },
      { label: "Coaches: new player alerts", href: "#alerts-players" },
    ],
  },
  {
    heading: "My account",
    links: [
      { label: "Post a listing", href: "/guest-play/posts/new" },
      { label: "Post a Quick Post", href: "/quick-posts/new" },
      { label: "Add a tournament", href: "/tournaments/new" },
      { label: "My account", href: "/dashboard" },
    ],
  },
  {
    heading: "Resources",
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

  if (sent) return <p className="mg-cform-ok">Thanks! We got your message and usually reply within 24 hours.</p>;

  return (
    <form onSubmit={send} className="mg-cform">
      <div className="mg-two">
        <input aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <input aria-label="Your email" type="email" required placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <textarea aria-label="Message" required rows={3} placeholder="How can we help?" value={message} onChange={(e) => setMessage(e.target.value)} />
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" />
      {error && <p className="mg-cform-err">{error}</p>}
      <button type="submit" disabled={busy} className="mg-btn mg-navy">{busy ? "Sending..." : "Send message"}</button>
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
    <footer className="mg-foot">
      {/* Listing alerts live in the footer (Neil 2026-12-18); confirm/unsubscribe links land on #alerts. */}
      <div ref={alertsRef} className={`mg-wrap mg-alerts ${pageHasAlerts ? "hidden" : ""}`}>
        <Suspense fallback={null}><AlertSignup /></Suspense>
      </div>
      <div className="mg-wrap mg-fmain">
        <div>
          <MgpBrand />
          <p>Guest play for youth soccer families and coaches.</p>
        </div>
        {COLUMNS.map((c) => (
          <nav key={c.heading} aria-label={c.heading}>
            <h2>{c.heading}</h2>
            {c.links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          </nav>
        ))}
        <div id="contact" className="mg-fcontact">
          <h2>Contact us</h2>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: "0 0 12px" }}>Questions about a listing or the site? Send us a note.</p>
          <ContactForm />
        </div>
      </div>
      <div className="mg-wrap mg-fbase">
        <span>© {new Date().getFullYear()} MyGuestPlayers</span>
        <span><a href="/blog">Blog</a> · <a href="/browse?tab=all">All listings</a></span>
      </div>
    </footer>
  );
}
