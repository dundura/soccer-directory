// A service's or product's own page (/service/<slug>, /product/<slug>): navy hero like the profiles
// (its photo, else the host's photo and logo), then About, price, ages, where, Book or Buy, Contact.
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getListingServiceBySlug, getListingNameById, getListingSlugById } from "@/lib/db";
import { safeHttpUrl } from "@/lib/safe-url";
import { OFFER_DIRECTORY, SERVICE_DIRECTORY_LABELS, OFFER_WORDS, type OfferKind } from "@/lib/service-types";
import { OwnerOnly } from "@/components/snm/profile-client";

const PATHS: Record<string, string> = { club: "clubs", team: "teams" };

async function hostArt(type: string, id: string): Promise<{ image?: string; logo?: string }> {
  try {
    const { neon } = await import("@neondatabase/serverless");
    const q = neon(process.env.DATABASE_URL!);
    const rows = type === "club"
      ? await q`SELECT image_url, team_photo, logo FROM clubs WHERE id = ${id} LIMIT 1`
      : await q`SELECT image_url, team_photo, logo FROM teams WHERE id = ${id} LIMIT 1`;
    const r = rows[0] || {};
    const url = (v: unknown) => (typeof v === "string" && /^https?:\/\//i.test(v) ? v : undefined);
    return { image: url(r.image_url) || url(r.team_photo), logo: url(r.logo) };
  } catch { return {}; }
}

export async function offerMetadata(kind: OfferKind, serviceId: string): Promise<Metadata> {
  const s = await getListingServiceBySlug(serviceId);
  if (!s) return {};
  const host = (await getListingNameById(s.listingType, s.listingId)) || "";
  const description = (s.description || `${s.serviceType} from ${host}`).replace(/\s+/g, " ").slice(0, 160);
  return {
    title: `${s.title} | ${host} | Soccer Near Me`,
    description,
    alternates: { canonical: `https://www.soccer-near-me.com/${OFFER_WORDS[s.kind].path}/${s.slug}` },
    openGraph: { title: `${s.title} | ${host}`, description, images: s.image ? [s.image] : undefined },
  };
}

export async function OfferPage({ kind, serviceId }: { kind: OfferKind; serviceId: string }) {
  const s = await getListingServiceBySlug(serviceId);
  if (!s || !PATHS[s.listingType]) notFound();
  if (s.kind !== kind) redirect(`/${OFFER_WORDS[s.kind].path}/${s.slug}`);
  const w = OFFER_WORDS[kind];
  const [hostName, hostSlug, art] = await Promise.all([
    getListingNameById(s.listingType, s.listingId), getListingSlugById(s.listingType, s.listingId), hostArt(s.listingType, s.listingId),
  ]);
  const name = hostName || "this organization";
  const profile = hostSlug ? `/${PATHS[s.listingType]}/${hostSlug}` : "/";
  const image = s.image || art.image;
  const book = safeHttpUrl(s.bookUrl);
  const dir = OFFER_DIRECTORY[s.serviceType] || (kind === "product" ? "shop" : "services");
  const facts: [string, string | undefined][] = [[w.title, s.serviceType], ["Price", s.price], ["Ages", s.ages], [w.where, s.area]];
  const edit = `/${w.path}/new?type=${s.listingType}&id=${encodeURIComponent(s.listingId)}&slug=${encodeURIComponent(hostSlug || "")}&edit=${encodeURIComponent(s.id)}`;

  return (
    <div className="sn-page sp-page">
      <div className="sn-wrap py-3.5 text-sm text-muted">
        <a href={`/${dir}`} className="text-primary hover:underline">{SERVICE_DIRECTORY_LABELS[dir]}</a>{" › "}
        <a href={profile} className="text-primary hover:underline">{name}</a>{" › "}
        <span>{s.title}</span>
      </div>

      <section className={`sp-hero ${image ? "" : "sp-nophoto"}`} aria-labelledby="offerTitle">
        <div className="sn-wrap sp-heroin">
          {image && <div className="sp-heroimg"><img src={image} alt={s.image ? s.title : name} /></div>}
          <div className="sp-herotext">
            <div className="sp-identity">
              {art.logo && <div className="sp-mark"><img src={art.logo} alt={`${name} logo`} /></div>}
              <div className="sp-title"><h1 id="offerTitle">{s.title}</h1></div>
            </div>
            <p className="sp-offer"><strong>{s.serviceType} · </strong>{kind === "product" ? "From" : "Offered by"} <a href={profile} className="underline underline-offset-4">{name}</a></p>
          </div>
        </div>
      </section>

      <div className="sn-wrap sp-details">
        <OwnerOnly listingType={s.listingType} listingId={s.listingId}>
          <p className="mb-4"><a className="sn-btn sn-secondary" href={edit}>Edit {w.one}</a></p>
        </OwnerOnly>
        <section className="sp-about">
          <h2>About this {w.one}</h2>
          <dl className="sp-detaillist">
            {facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {(s.description || "").split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
          <p className="mt-5 flex flex-wrap gap-3">
            {book && <a className="sn-btn" href={book} target="_blank" rel="noopener noreferrer">{w.buy} ↗</a>}
            {s.contactEmail
              ? <a className={`sn-btn ${book ? "sn-secondary" : ""}`} href={`mailto:${s.contactEmail}`}>Contact {name}</a>
              : <a className={`sn-btn ${book ? "sn-secondary" : ""}`} href={`${profile}#contact`}>Contact {name}</a>}
            <a className="sn-btn sn-secondary" href={profile}>View profile</a>
          </p>
        </section>
      </div>
    </div>
  );
}
