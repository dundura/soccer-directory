"use client";
// MyGuestPlayers footer (Neil 2026-12-18; redesign look 2026-12-19): alerts, site guide links and a short contact form that emails Neil.
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AlertSignup } from "./alert-signup";
import { MgpBrand } from "./mgp-header";


// Since the Soccer Near Me merge (2026-12-25) the footer covers the whole site: guest play, the directory
// ("Find soccer near you") and resources.
const COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Guest play",
    links: [
      { label: "Find opportunities", href: "/browse?tab=teams" },
      { label: "Find guest players", href: "/browse?tab=players" },
      { label: "Search all listings", href: "/browse" },
      { label: "Post a listing", href: "/guest-play/posts/new" },
      { label: "Get listing alerts", href: "#alerts" },
      { label: "What is a guest player?", href: "/blog/what-is-a-guest-player-youth-soccer" },
    ],
  },
  {
    heading: "Find soccer near you",
    links: [
      { label: "Clubs", href: "/clubs" },
      { label: "Top clubs by state", href: "/top-soccer-clubs" },
      { label: "Teams", href: "/teams" },
      { label: "Tryouts", href: "/tryouts" },
      { label: "Camps", href: "/camps" },
      { label: "Tournaments", href: "/tournaments" },
      { label: "Trainers", href: "/trainers" },
      { label: "Rankings", href: "/rankings" },
      { label: "College recruiting", href: "/college-recruiting" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "Articles", href: "/articles" },
      { label: "Free resources", href: "/free" },
      { label: "Podcasts", href: "/podcasts" },
      { label: "7 best training apps", href: "/blog/best-soccer-training-apps-2027" },
      { label: "Get listed", href: "/get-listed" },
      { label: "Forum", href: "/forum" },
      { label: "Help center", href: "/faq" },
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
  // No listing alerts box on the pro/rel ebook sign-up page (Neil 2026-12-25: "on this page only").
  const noAlerts = (usePathname() || "").replace(/^\/mgp(?=\/|$)/, "") === "/promotion-and-relegation";
  return (
    <footer className="mg-foot">
      {/* Listing alerts live in the footer (Neil 2026-12-18); confirm/unsubscribe links land on #alerts. */}
      <div ref={alertsRef} className={`mg-wrap mg-alerts ${pageHasAlerts || noAlerts ? "hidden" : ""}`}>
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
        <span><a href="/dashboard">My account</a> · <a href="/site-map">Site map</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></span>
      </div>
      {/* The one place the Amazon Associates line appears (Neil 2026-12-29); the program requires it on the site. */}
      <p className="mg-wrap" style={{ fontSize: 12, color: "var(--muted)", paddingBottom: 18 }}>As an Amazon Associate we earn from qualifying purchases.</p>
    </footer>
  );
}
