// myguestplayers.com/tournaments/[slug]: a Soccer Near Me tournament in the MyGuestPlayers look (Neil 2026-12-22).
// Same approved row as soccer-near-me.com/tournaments/[slug]; the canonical stays there.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTournamentBySlug, getTournaments } from "@/lib/db";
import { MgpPage, MgpHero, MgpBackLink, MgpEyebrow, MgpVideo, PostPhotos, metaLine } from "@/components/mgp/mgp-ui";
import { DetailsWithImage, DEFAULT_PLAYER_LISTING_IMAGE } from "@/components/mgp/team-listing-view";
import { ShareButton } from "@/components/mgp/share";
import { MgpCards, MgpSectionTop } from "@/components/mgp/mgp-cards";
import { TournamentAddedNote } from "@/components/mgp/tournament-form";
import { isFutsalTournament, isPastTournament, splitTournaments, tournamentCard } from "@/lib/mgp-tournaments";

export const revalidate = 3600;
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

const plain = (html?: string) => (html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const ext = (u?: string) => (!u ? undefined : /^https?:\/\//i.test(u) ? u : `https://${u}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTournamentBySlug(slug).catch(() => null);
  if (!t) return { title: { absolute: "Tournament not found | MyGuestPlayers" } };
  const where = [t.city?.trim(), t.state?.trim()].filter(Boolean).join(", ");
  const title = `${t.name.trim()} | Soccer Tournament${where ? ` in ${where}` : ""} | MyGuestPlayers`;
  const description = plain(t.description).slice(0, 160) || `Youth soccer tournament${where ? ` in ${where}` : ""}${t.dates ? `, ${t.dates}` : ""}.`;
  const image = t.imageUrl || t.teamPhoto || t.logo;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `https://www.soccer-near-me.com/tournaments/${slug}` },
    openGraph: { title, description, url: `https://myguestplayers.com/tournaments/${slug}`, siteName: "MyGuestPlayers", ...(image ? { images: [image] } : {}) },
  };
}

export default async function MgpTournamentPage({ params }: Props) {
  const { slug } = await params;
  const t = await getTournamentBySlug(slug);
  if (!t) notFound();

  const past = isPastTournament(t);
  const register = ext(t.registrationUrl);
  const where = [t.city?.trim(), t.state?.trim()].filter(Boolean).join(", ");
  const image = t.imageUrl || t.teamPhoto || t.logo;
  const others = splitTournaments((await getTournaments().catch(() => [])).filter((o) => o.slug !== slug)).upcoming
    .sort((a, b) => Number(b.state === t.state) - Number(a.state === t.state))
    .slice(0, 3)
    .map(tournamentCard);
  const registerBtn = register ? <a className="mg-btn" href={register} target="_blank" rel="noopener noreferrer">Register ↗</a> : undefined;

  return (
    <MgpPage hero={
      <MgpHero>
        <div className="flex items-start justify-between gap-3">
          <MgpBackLink tone="light" href="/tournaments">All tournaments</MgpBackLink>
          <ShareButton path={`/tournaments/${slug}`} title={t.name.trim()} />
        </div>
        <MgpEyebrow tone="light">{[isFutsalTournament(t) ? "Futsal tournament" : "Tournament", t.state?.trim()].filter(Boolean).join(" · ")}</MgpEyebrow>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="min-w-0">
            {past && <p className="mb-2 inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-bold text-white">Past tournament</p>}
            <h1 className="text-3xl sm:text-[38px] font-bold leading-tight text-white">{t.name.trim()}</h1>
            {t.tagline && <p className="text-[17px] text-white/90 mt-1">{t.tagline}</p>}
            <p className="text-[15px] text-white/80 mt-1">{metaLine([t.organizer, where, t.dates])}</p>
          </div>
          {registerBtn && <div className="shrink-0">{registerBtn}</div>}
        </div>
      </MgpHero>
    }>
      <TournamentAddedNote />
      <DetailsWithImage
        items={[
          { label: "Dates", value: t.dates },
          { label: "Ages", value: t.ageGroups },
          { label: "Gender", value: t.gender },
          { label: "Level", value: t.level },
          { label: "Format", value: t.format },
          { label: "Entry fee", value: t.entryFee },
          { label: "Location", value: where },
          { label: "Organizer", value: t.organizer },
        ]}
        image={image}
        fallbackImage={DEFAULT_PLAYER_LISTING_IMAGE}
        alt={t.name}
        action={registerBtn}
      />

      {(t.description || t.photos?.length || t.videoUrl) && (
        <section className="py-6 space-y-4">
          <h2 className="text-2xl font-bold text-primary">About this tournament</h2>
          {t.description && <div className="text-lg leading-relaxed text-primary whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" dangerouslySetInnerHTML={{ __html: t.description }} />}
          <PostPhotos photos={t.photos} alt={t.name} />
          <MgpVideo url={t.videoUrl} />
        </section>
      )}

      {others.length > 0 && (
        <section className="border-t border-gray-200 pt-8 mt-8">
          <MgpSectionTop title="More upcoming tournaments" href="/tournaments" cta="All tournaments" />
          <MgpCards items={others} />
        </section>
      )}
    </MgpPage>
  );
}
