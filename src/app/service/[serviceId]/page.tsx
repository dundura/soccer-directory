// A service's own page: navy hero like the profiles (service photo, else the host's photo and
// logo), then About this service with price, ages, where, and Book / Contact (Neil 2026-12-19).
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListingServiceBySlug, getListingNameById, getListingSlugById } from "@/lib/db";
import { safeHttpUrl } from "@/lib/safe-url";
import { SERVICE_DIRECTORY, SERVICE_DIRECTORY_LABELS, isServiceType } from "@/lib/service-types";
import { OwnerOnly } from "@/components/snm/profile-client";

export const revalidate = 3600;
type Props = { params: Promise<{ serviceId: string }> };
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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { serviceId } = await params;
  const s = await getListingServiceBySlug(serviceId);
  if (!s) return {};
  const host = (await getListingNameById(s.listingType, s.listingId)) || "";
  const description = (s.description || `${s.serviceType} from ${host}`).replace(/\s+/g, " ").slice(0, 160);
  return {
    title: `${s.title} | ${host} | Soccer Near Me`,
    description,
    alternates: { canonical: `https://www.soccer-near-me.com/service/${s.slug}` },
    openGraph: { title: `${s.title} | ${host}`, description, images: s.image ? [s.image] : undefined },
  };
}

export default async function ServicePage({ params }: Props) {
  const { serviceId } = await params;
  const s = await getListingServiceBySlug(serviceId);
  if (!s || !PATHS[s.listingType]) notFound();
  const [hostName, hostSlug, art] = await Promise.all([
    getListingNameById(s.listingType, s.listingId), getListingSlugById(s.listingType, s.listingId), hostArt(s.listingType, s.listingId),
  ]);
  const name = hostName || "this organization";
  const profile = hostSlug ? `/${PATHS[s.listingType]}/${hostSlug}` : "/";
  const image = s.image || art.image;
  const book = safeHttpUrl(s.bookUrl);
  const dir = isServiceType(s.serviceType) ? SERVICE_DIRECTORY[s.serviceType] : "services";
  const facts: [string, string | undefined][] = [["Service", s.serviceType], ["Price", s.price], ["Ages", s.ages], ["Where", s.area]];
  const edit = `/service/new?type=${s.listingType}&id=${encodeURIComponent(s.listingId)}&slug=${encodeURIComponent(hostSlug || "")}&edit=${encodeURIComponent(s.id)}`;

  return (
    <div className="sn-page sp-page">
      <div className="sn-wrap py-3.5 text-sm text-muted">
        <a href={`/${dir}`} className="text-primary hover:underline">{SERVICE_DIRECTORY_LABELS[dir]}</a>{" › "}
        <a href={profile} className="text-primary hover:underline">{name}</a>{" › "}
        <span>{s.title}</span>
      </div>

      <section className={`sp-hero ${image ? "" : "sp-nophoto"}`} aria-labelledby="serviceTitle">
        <div className="sn-wrap sp-heroin">
          {image && <div className="sp-heroimg"><img src={image} alt={s.image ? s.title : name} /></div>}
          <div className="sp-herotext">
            <div className="sp-identity">
              {art.logo && <div className="sp-mark"><img src={art.logo} alt={`${name} logo`} /></div>}
              <div className="sp-title"><h1 id="serviceTitle">{s.title}</h1></div>
            </div>
            <p className="sp-offer"><strong>{s.serviceType} · </strong>Offered by <a href={profile} className="underline underline-offset-4">{name}</a></p>
          </div>
        </div>
      </section>

      <div className="sn-wrap sp-details">
        <OwnerOnly listingType={s.listingType} listingId={s.listingId}>
          <p className="mb-4"><a className="sn-btn sn-secondary" href={edit}>Edit service</a></p>
        </OwnerOnly>
        <section className="sp-about">
          <h2>About this service</h2>
          <dl className="sp-detaillist">
            {facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {(s.description || "").split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
          <p className="mt-5 flex flex-wrap gap-3">
            {book && <a className="sn-btn" href={book} target="_blank" rel="noopener noreferrer">Book now ↗</a>}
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
