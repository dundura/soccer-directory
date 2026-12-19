// Inner page for an event on a team's own schedule (tryout, camp, clinic, practice), so every
// event card on a profile links to a page. Same navy hero as the profile: the team's photo,
// logo and name are the defaults (Neil 2026-12-19).
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTeamBySlug } from "@/lib/db";
import { parseDayRange, dayRangeEnded } from "@/lib/event-dates";
import { scheduleEventAt } from "@/lib/profile-events";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string; n: string }> };

async function load(slug: string, n: string) {
  const team = await getTeamBySlug(slug).catch(() => null);
  if (!team) return null;
  const ev = scheduleEventAt(team.events, Number(n));
  return ev ? { team, ev } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, n } = await params;
  const d = await load(slug, n);
  if (!d) return {};
  const title = `${d.ev.name} | ${d.team.name} | Soccer Near Me`;
  const description = `${d.team.name} is hosting ${d.ev.name}${d.ev.date ? ` on ${d.ev.date}` : ""} in ${[d.team.city, d.team.state].filter(Boolean).join(", ")}.`;
  return { title, description, alternates: { canonical: `https://www.soccer-near-me.com/teams/${slug}/events/${n}` } };
}

export default async function TeamScheduleEventPage({ params }: Props) {
  const { slug, n } = await params;
  const d = await load(slug, n);
  if (!d) notFound();
  const { team, ev } = d;
  const image = team.imageUrl || team.teamPhoto || undefined;
  const ended = dayRangeEnded(parseDayRange(ev.date));
  const place = ev.location && !/^tbd$/i.test(ev.location) ? ev.location : [team.city, team.state].filter(Boolean).join(", ");
  const kind = (ev.type || "event").toLowerCase();
  const profile = `/teams/${slug}`;

  return (
    <div className="sn-page sp-page">
      <div className="sn-wrap py-3.5 text-sm text-muted">
        <a href="/teams" className="text-primary hover:underline">Teams</a>{" › "}
        <a href={profile} className="text-primary hover:underline">{team.name}</a>{" › "}
        <span>{ev.name}</span>
      </div>

      <section className={`sp-hero ${image ? "" : "sp-nophoto"}`} aria-labelledby="eventTitle">
        <div className="sn-wrap sp-heroin">
          {image && <div className="sp-heroimg"><img src={image} alt={team.name} /></div>}
          <div className="sp-herotext">
            <div className="sp-identity">
              {team.logo && <div className="sp-mark"><img src={team.logo} alt={`${team.name} logo`} /></div>}
              <div className="sp-title"><h1 id="eventTitle">{ev.name}</h1></div>
            </div>
            <p className="sp-offer">
              {ev.type && <strong>{ev.type} · </strong>}
              Hosted by <a href={profile} className="underline underline-offset-4">{team.name}</a>
            </p>
          </div>
        </div>
      </section>

      <div className="sn-wrap sp-details">
        <section className="sp-about">
          {ended && (
            <p className="mb-5 rounded-xl bg-[#f3f7fb] border border-border px-4 py-3 text-sm text-primary">
              <strong>This event has ended.</strong>{" "}
              <a href={`${profile}#events`} className="font-semibold text-accent hover:underline">See upcoming events from {team.name} →</a>
            </p>
          )}
          <h2>About this event</h2>
          <dl className="sp-detaillist">
            {ev.date && <div><dt>Dates</dt><dd>{ev.date}</dd></div>}
            {place && <div><dt>Location</dt><dd>{place}</dd></div>}
            {(team.ageGroup || team.gender) && <div><dt>Players</dt><dd>{[team.ageGroup, team.gender].filter(Boolean).join(" ")}</dd></div>}
          </dl>
          <p>{team.name} is hosting {/^[aeiou]/.test(kind) ? "an" : "a"} {kind}. Contact the team for times, cost and how to sign up.</p>
          <p className="mt-5 flex flex-wrap gap-3">
            <a className="sn-btn" href={`${profile}#contact`}>Contact {team.name}</a>
            <a className="sn-btn sn-secondary" href={profile}>View team profile</a>
          </p>
        </section>
      </div>
    </div>
  );
}
