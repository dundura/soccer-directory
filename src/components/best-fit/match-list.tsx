// Match cards for the best-fit results and confirmed pages (logo/crest or initials badge).
import { initials, type Match } from "@/lib/best-fit/shared";
import { BF_LINKS } from "@/lib/best-fit/emails";

/** On a Vercel preview the MyGuestPlayers pages live under /mgp; links stay relative to the host. */
function local(href: string) {
  return href.replace(/^https:\/\/myguestplayers\.com/, "");
}

export function MatchCard({ m, n, as = "h2" }: { m: Match; n?: number; as?: "h2" | "h3" }) {
  const H = as;
  const href = local(m.href);
  return (
    <li className="bfr-card" style={n === undefined ? { gridTemplateColumns: "64px 1fr" } : undefined}>
      {n !== undefined && <span className="bfr-num" aria-hidden="true">{n}</span>}
      {m.logo ? <img className="bfr-crest" src={m.logo} alt="" width={64} height={64} loading="lazy" /> : <span className="bfr-initials" aria-hidden="true">{initials(m.name)}</span>}
      <div>
        <H><a href={href}>{m.name}</a></H>
        <p className="bfr-meta">{[m.place, m.level].filter(Boolean).join(" · ")}</p>
        <p className="bfr-why">{m.why}</p>
        <a className="bfr-go" href={href}>See the {href.includes("/ecnl/") ? "club" : "guide"} <span aria-hidden="true">→</span></a>
      </div>
    </li>
  );
}

export function MatchList({ matches, start = 1 }: { matches: Match[]; start?: number }) {
  return <ol className="bfr-list">{matches.map((m, i) => <MatchCard key={m.href + i} m={m} n={start + i} />)}</ol>;
}

/** MyGuestPlayers guest-player CTA under the matches. */
export function GuestCta() {
  return (
    <section className="bfr-cta">
      <div>
        <h2>Get seen by coaches</h2>
        <p>Guest play at tournaments and showcases is the fastest way in.</p>
      </div>
      <div className="bfr-cta-btns">
        <a className="bfr-btn" href={BF_LINKS.browse.replace("https://myguestplayers.com", "")}>Find a guest player spot</a>
        <a className="bfr-btn alt" href={BF_LINKS.player.replace("https://myguestplayers.com", "")}>Post your player</a>
      </div>
    </section>
  );
}

