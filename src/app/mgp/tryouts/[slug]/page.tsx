// myguestplayers.com/tryouts/[slug]: a Soccer Near Me tryout in the MyGuestPlayers look (Neil 2026-12-19).
// Reads the same approved tryouts row as soccer-near-me.com/tryouts/[slug], so new tryouts appear here
// automatically. The canonical stays on Soccer Near Me (the original listing) to avoid duplicate pages.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTryoutBySlug, getTryouts } from "@/lib/db";
import { MgpPage, MgpHero, MgpBackLink, MgpButton, MgpEyebrow, MgpVideo, PostPhotos, WebsiteLink, metaLine } from "@/components/mgp/mgp-ui";
import { DetailsWithImage, DEFAULT_PLAYER_LISTING_IMAGE } from "@/components/mgp/team-listing-view";
import { ShareButton } from "@/components/mgp/share";
import { MgpCards, MgpSectionTop } from "@/components/mgp/mgp-cards";
import { isPastTryout, tryoutCard } from "@/lib/mgp-tryouts";
import { ContactTryoutForm } from "@/app/tryouts/[slug]/contact-form";

export const revalidate = 3600;
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

const plain = (html?: string) => (html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const ext = (u?: string) => (!u ? undefined : /^https?:\/\//i.test(u) ? u : `https://${u}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTryoutBySlug(slug).catch(() => null);
  if (!t) return { title: { absolute: "Tryout not found | MyGuestPlayers" } };
  const where = [t.city, t.state].filter(Boolean).join(", ");
  const title = `${t.name} | Soccer Tryout${where ? ` in ${where}` : ""} | MyGuestPlayers`;
  const description = plain(t.description).slice(0, 160) || `Soccer tryout${where ? ` in ${where}` : ""}.`;
  const image = t.imageUrl || t.teamPhoto || t.logo;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `https://www.soccer-near-me.com/tryouts/${slug}` },
    openGraph: { title, description, url: `https://myguestplayers.com/tryouts/${slug}`, siteName: "MyGuestPlayers", ...(image ? { images: [image] } : {}) },
  };
}

export default async function MgpTryoutPage({ params }: Props) {
  const { slug } = await params;
  const t = await getTryoutBySlug(slug);
  if (!t) notFound();

  const past = t.isPast || isPastTryout(t);
  const register = ext(t.registrationUrl);
  const where = [t.city, t.state].filter(Boolean).join(", ");
  const image = t.imageUrl || t.teamPhoto || t.logo;
  const others = (await getTryouts().catch(() => []))
    .filter((o) => o.slug !== slug && !isPastTryout(o))
    .sort((a, b) => Number(b.state === t.state) - Number(a.state === t.state))
    .slice(0, 3)
    .map(tryoutCard);

  return (
    <MgpPage hero={
      <MgpHero>
        <div className="flex items-start justify-between gap-3">
          <MgpBackLink tone="light" href="/tryouts">All tryouts</MgpBackLink>
          <ShareButton path={`/tryouts/${slug}`} title={t.name} />
        </div>
        <MgpEyebrow tone="light">{[t.tryoutType || "Tryout", t.state].filter(Boolean).join(" · ")}</MgpEyebrow>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="min-w-0">
            {past && <p className="mb-2 inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-bold text-white">Past tryout</p>}
            <h1 className="text-3xl sm:text-[38px] font-bold leading-tight text-white">{t.name}</h1>
            {t.tagline && <p className="text-[17px] text-white/90 mt-1">{t.tagline}</p>}
            <p className="text-[15px] text-white/80 mt-1">{[t.organizerName, t.clubName, where].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="shrink-0">
            {register
              ? <a className="mg-btn" href={register} target="_blank" rel="noopener noreferrer">Register ↗</a>
              : <MgpButton href="#contact">Contact the organizer</MgpButton>}
          </div>
        </div>
      </MgpHero>
    }>
      <DetailsWithImage
        items={[
          { label: "Dates", value: t.dates },
          { label: "Time", value: t.time },
          { label: "Ages", value: t.ageGroup },
          { label: "Gender", value: t.gender },
          { label: "Cost", value: t.cost },
          { label: "Location", value: metaLine([t.location || t.address, where]) },
        ]}
        image={image}
        fallbackImage={DEFAULT_PLAYER_LISTING_IMAGE}
        alt={t.name}
        websiteUrl={t.website}
        action={register ? <a className="mg-btn" href={register} target="_blank" rel="noopener noreferrer">Register ↗</a> : undefined}
      />

      <section className="py-6 space-y-4">
        <h2 className="text-2xl font-bold text-primary">About this tryout</h2>
        {t.description
          ? <div className="text-lg leading-relaxed text-primary whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" dangerouslySetInnerHTML={{ __html: t.description }} />
          : <p className="text-lg text-muted">Ask the organizer what to bring and how players are evaluated.</p>}
        <PostPhotos photos={t.photos} alt={t.name} />
        <MgpVideo url={t.videoUrl} />
        {(t.phone || t.socialMedia?.facebook || t.socialMedia?.instagram) && (
          <div className="flex flex-wrap gap-6 text-[17px] font-bold text-primary">
            {t.phone && <span>Phone: {t.phone}</span>}
            {t.socialMedia?.instagram && <a href={t.socialMedia.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-accent">Instagram ↗</a>}
            {t.socialMedia?.facebook && <a href={t.socialMedia.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-accent">Facebook ↗</a>}
          </div>
        )}
        {t.website && !register && <p className="text-[17px] font-bold"><WebsiteLink url={t.website} /></p>}
      </section>

      <section id="contact" className="border-t border-gray-200 pt-6 scroll-mt-24">
        <h2 className="text-2xl font-bold text-primary mb-1">Contact the organizer</h2>
        <p className="text-muted mb-5">Have questions about this tryout? Send a message to the organizer.</p>
        <ContactTryoutForm tryoutName={t.name} slug={slug} />
      </section>

      {others.length > 0 && (
        <section className="border-t border-gray-200 pt-8 mt-8">
          <MgpSectionTop title="More upcoming tryouts" href="/tryouts" cta="All tryouts" />
          <MgpCards items={others} />
        </section>
      )}
    </MgpPage>
  );
}
