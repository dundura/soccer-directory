// Match cards for the best-fit results and confirmed pages (designs 08 + 12, per-guide results cards):
// crest or initials, rank badge, place line, pills, one line per reason with an icon, "See the ..." link.
import { ArrowRight, Car, Check, ChevronLeft, Landmark, MapPin, Trophy, Users, Wallet, type LucideIcon } from "lucide-react";
import { BORDER_TITLE, initials, seeLabel, type Match } from "@/lib/best-fit/shared";
import { BF_LINKS } from "@/lib/best-fit/emails";

/** On a Vercel preview the MyGuestPlayers pages live under /mgp; links stay relative to the host. */
function local(href: string) {
  return href.replace(/^https:\/\/myguestplayers\.com/, "");
}

function factIcon(t: string): LucideIcon {
  if (/^close to home/i.test(t)) return Check;
  if (/\bmi from\b|\bmi away\b|\bmin from\b/i.test(t)) return /tournament/.test(t) ? Car : MapPin;
  if (/conference$/i.test(t) && /power|academic/i.test(t)) return Trophy;
  if (/^(public|private|service academy)$/i.test(t)) return Landmark;
  if (/per team|team fee|\$/i.test(t)) return Wallet;
  if (/guest players/i.test(t)) return Users;
  return Check;
}

export function MatchCard({ m, n, as = "h2" }: { m: Match; n?: number; as?: "h2" | "h3" }) {
  const H = as;
  const href = local(m.href);
  const tourney = href.includes("/youth-tournaments/");
  const facts = m.why.split(" · ").filter(Boolean);
  return (
    <li className="bfr-card">
      <div className="bfr-head">
        {m.logo ? <img className="bfr-crest" src={m.logo} alt="" width={56} height={56} loading="lazy" /> : <span className={`bfr-initials bfr-i${Math.min(initials(m.name).length, 4)}`} aria-hidden="true">{initials(m.name)}</span>}
        <div className="bfr-name">
          <H><a href={href}>{m.name}</a></H>
          {m.sub && <p className="bfr-subname">{m.sub}</p>}
        </div>
        {n !== undefined && <span className={`bfr-num${n === 1 ? " first" : ""}`} aria-label={`Number ${n}`}>{n}</span>}
      </div>
      <p className="bfr-meta">{tourney ? [m.level, m.place].filter(Boolean).join(" · ") : [m.place, m.level].filter(Boolean).join(" · ")}</p>
      {m.chips && m.chips.length > 0 && <ul className="bfr-chips">{m.chips.map((c) => <li key={c}>{c}</li>)}</ul>}
      <ul className="bfr-facts">
        {facts.map((f) => {
          const I = tourney && /\bmi from\b/.test(f) ? Car : factIcon(f);
          return <li key={f}><I size={18} strokeWidth={1.9} aria-hidden="true" />{f}</li>;
        })}
      </ul>
      <a className="bfr-go" href={href}>{m.cta ?? seeLabel(m.href)} <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" /></a>
    </li>
  );
}

export function MatchList({ matches, start = 1, all }: { matches: Match[]; start?: number; all?: boolean }) {
  // Border matches come last (bestFit); a full-width heading starts their section.
  const first = matches.findIndex((m) => m.border);
  return (
    <ol className={`bfr-list${all ? " bfr-all" : ""}`}>
      {matches.map((m, i) => [
        i === first ? <li key="bfr-border" className="bfr-sep"><h2>{BORDER_TITLE}</h2><p>Not in your state, but a short drive from home.</p></li> : null,
        <MatchCard key={m.href + i} m={m} n={start + i} />,
      ])}
    </ol>
  );
}

const rel = (u: string) => u.replace("https://myguestplayers.com", "");

/** MyGuestPlayers guest-player CTA under the matches (per guide: tournaments, college). */
export function GuestCta({ guide }: { guide?: string }) {
  const c =
    guide === "tournaments"
      ? { h: "Need players for this event?", p: "", a: ["Post a guest player spot", rel(BF_LINKS.team)], b: ["Find a guest player spot", rel(BF_LINKS.browse)] }
      : guide === "college" || guide === "hbcu" || guide === "canada" || guide === "collegeclub"
        ? { h: "Get seen by college coaches", p: "", a: ["Find a college showcase", "/youth-tournaments"], b: ["Post your player", rel(BF_LINKS.player)] }
        : guide === "clubs"
          ? { h: "Try a club before you commit: guest play", p: "", a: ["Find a guest player spot", rel(BF_LINKS.browse)], b: ["Post your player", rel(BF_LINKS.player)] }
          : { h: "Get seen by coaches", p: "Guest play at tournaments and showcases is the fastest way in.", a: ["Find a guest player spot", rel(BF_LINKS.browse)], b: ["Post your player", rel(BF_LINKS.player)] };
  return (
    <section className="bfr-cta">
      <div>
        <h2>{c.h}</h2>
        {c.p && <p>{c.p}</p>}
      </div>
      <div className="bfr-cta-btns">
        <a className="bfr-btn" href={c.a[1]}>{c.a[0]}</a>
        <a className="bfr-btn alt" href={c.b[1]}>{c.b[0]}</a>
      </div>
    </section>
  );
}

/** "Closest MLS academy to you" under the world top 3 (design 05 results). */
export function ExtraCard({ title, m, from }: { title: string; m: Match; from?: string }) {
  return (
    <a className="bfr-xcard" href={local(m.href)}>
      {m.logo ? <img src={m.logo} alt="" width={56} height={56} loading="lazy" /> : <span className="bfr-initials" aria-hidden="true">{initials(m.name)}</span>}
      <span><small>{title}</small><b>{m.name}</b>{m.miles !== undefined && <span>{m.miles} mi from {from ?? "home"}</span>}</span>
    </a>
  );
}

export function BackLink({ href }: { href: string }) {
  return <a className="bfr-backlink" href={href}><ChevronLeft size={16} strokeWidth={2.4} aria-hidden="true" />Back to the guide</a>;
}
