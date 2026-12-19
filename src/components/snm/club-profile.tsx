// Club and team profile layout (2026-12 profile design package): full-width navy hero with the
// name as the only H1, events block, About, owner content, then the Soccer Near Me resources
// block. Only the club and team pages use this; every other profile keeps ProfileShell.
import type { ReactNode } from "react";
import { ReadMore } from "./read-more";
import { getBlogPosts, getBlogPostBySlug } from "@/lib/db";
import type { ProfileEvent } from "@/lib/profile-events";
import type { ListingService } from "@/lib/db";
import { Crumbs, realImage, DIRECTORY_ART } from "./cards";
import { SaveButton } from "./saved";
import { ShareLink } from "./share-link";
import { Icon } from "./icon";
import { ContactButton, ContactPanel, ContactProvider, MoreEvents, OwnerBar, OwnerOnly, ArtImg } from "./profile-client";

export type HeroFact = { icon: string; label: string; value?: string | null; href?: string };

const PROFILE_PANEL = "profile-contact";

export function ClubTeamProfile({
  listingType, listingId, slug, nameText, title, logo, photo, photoPosition, tagline, facts, events,
  aboutTitle, about, aboutExtra, aboutVideo, aboutSide, website, services = [], products = [], ownerId, crumbs, save, shareUrl, children, useDirectoryArt,
}: {
  listingType: "club" | "team";
  listingId: string;
  slug: string;
  nameText: string;
  title: ReactNode;               // the H1 (inline-editable for owners)
  logo?: string | null;
  photo?: string | null;
  photoPosition?: number;
  tagline?: ReactNode;
  facts: HeroFact[];
  events: ProfileEvent[];
  aboutTitle: string;
  about?: ReactNode;
  aboutExtra?: ReactNode;         // compact details under About (practices, phone, links)
  services?: ListingService[];    // Add service items (Neil 2026-12-19)
  products?: ListingService[];    // Add product items
  aboutSide?: ReactNode;          // shown under At a Glance in the left column (owner posts)
  aboutVideo?: ReactNode;         // the owner's video, shown in About under the description
  website?: string | null;
  ownerId: string | null;
  crumbs: [string, string?][];
  save: { href: string; name: string; kind?: string; place?: string; image?: string | null };
  shareUrl: string;
  children?: ReactNode;           // owner content: posts, photos & video, reviews, related profiles
  useDirectoryArt?: boolean;      // owner opted in: Soccer Near Me artwork stands in for a missing cover/logo only
}) {
  // Owner uploads first; the decorative defaults only fill a missing (or broken) slot when opted in.
  const ownCover = realImage(photo);
  const ownCrest = realImage(logo);
  const art = useDirectoryArt === true;
  const cover = ownCover || (art ? DIRECTORY_ART.banner : null);
  const crest = ownCrest || (art ? DIRECTORY_ART.logo : null);
  const shown = facts.filter((f) => f.value && String(f.value).trim());
  const noun = listingType === "club" ? "club" : "team";
  const first = events.slice(0, 3);
  const rest = events.slice(3);

  return (
    <ContactProvider>
      <div className="sn-page sp-page">
        <OwnerBar listingType={listingType} listingId={listingId} slug={slug} name={nameText} ownerId={ownerId} />

        {/* Breadcrumb with Save and Share sits at the top, above the hero (Neil 2026-12-19) */}
        <div className="sn-wrap sp-bar sp-bartop">
          <Crumbs items={crumbs} />
          <div className="sn-profiletools">
            <SaveButton item={save} withText />
            <ShareLink url={shareUrl} title={save.name} />
          </div>
        </div>

        <section className={`sp-hero ${cover ? "" : "sp-nophoto"}`} aria-labelledby="listingTitle">
          <div className="sn-wrap sp-heroin">
            {cover && (
              <div className="sp-heroimg">
                <ArtImg
                  src={cover}
                  fallback={art && ownCover ? DIRECTORY_ART.banner : undefined}
                  priority
                  className={ownCover ? "" : "sp-artbanner"}
                  style={ownCover ? { objectPosition: `50% ${photoPosition ?? 45}%` } : undefined}
                />
              </div>
            )}
            <div className="sp-herotext">
              <div className="sp-identity">
                {crest && <div className="sp-mark"><ArtImg src={crest} alt={ownCrest ? `${nameText} logo` : ""} fallback={art && ownCrest ? DIRECTORY_ART.logo : undefined} /></div>}
                <div id="listingTitle" className="sp-title">{title}</div>
              </div>
              {tagline && <div className="sp-offer">{tagline}</div>}
              {shown.length > 0 && (
                <div className="sp-facts">
                  {shown.map((f) => (
                    <div key={f.label}>
                      <Icon name={f.icon} size={18} />
                      <span><span className="sn-sr">{f.label}: </span>{f.href ? <a href={f.href}>{f.value}</a> : f.value}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="sp-ctas">
                <ContactButton panel={PROFILE_PANEL} scroll icon="down" className="sn-btn">Contact {noun}</ContactButton>
              </div>
            </div>
          </div>
        </section>

        <div className="sn-wrap sp-details">
          {events.length > 0 && (
            <section className="sp-events" id="events" aria-labelledby="sp-events-h">
              <h2 id="sp-events-h" className="sp-eventshead">Upcoming events</h2>
              {first.map((e) => <EventRow key={e.key} event={e} listingType={listingType} slug={slug} recipient={nameText} />)}
              {rest.length > 0 && (
                <MoreEvents count={rest.length}>
                  {rest.map((e) => <EventRow key={e.key} event={e} listingType={listingType} slug={slug} recipient={nameText} />)}
                </MoreEvents>
              )}
            </section>
          )}

          {services.length > 0 && (
            <section className="sp-events sp-services" id="services" aria-labelledby="sp-services-h">
              <h2 id="sp-services-h" className="sp-eventshead">Services</h2>
              {services.map((s) => <ServiceRow key={s.id} service={s} host={nameText} />)}
            </section>
          )}

          {products.length > 0 && (
            <section className="sp-events sp-services" id="products" aria-labelledby="sp-products-h">
              <h2 id="sp-products-h" className="sp-eventshead">Products</h2>
              {products.map((s) => <ServiceRow key={s.id} service={s} host={nameText} />)}
            </section>
          )}

          {(about || aboutExtra || website || aboutVideo) && (
            <section className={`sp-about${aboutExtra || aboutSide ? " sp-about-split" : ""}`}>
              {(aboutExtra || aboutSide) && (
                <div className="sp-aboutside">
                  {aboutExtra && (
                    <aside className="sp-glance" aria-labelledby="sp-glance-h">
                      <h2 id="sp-glance-h">At a Glance</h2>
                      {aboutExtra}
                    </aside>
                  )}
                  {aboutSide}
                </div>
              )}
              <div className="sp-aboutmain">
                <h2>{aboutTitle}</h2>
                {about && <ReadMore>{about}</ReadMore>}
                {aboutVideo ? (
                  <div className="sp-aboutvideo">{aboutVideo}</div>
                ) : (
                  <OwnerOnly listingType={listingType} listingId={listingId}>
                    <a className="sp-ownerlink sp-aboutvideo" href={`/dashboard?editType=${listingType}&editId=${encodeURIComponent(listingId)}`}><Icon name="square-play" size={16} />Add your own video</a>
                  </OwnerOnly>
                )}
                {website && <a className="sn-btn sn-secondary sp-visit" href={website} target="_blank" rel="noopener noreferrer"><Icon name="globe" size={18} />Visit website</a>}
              </div>
            </section>
          )}

          {children}

          <ContactPanel
            id={PROFILE_PANEL}
            listingType={listingType}
            slug={slug}
            recipient={nameText}
            subline={`Send a message to ${nameText}. They reply by email.`}
          />

        </div>

        <ProfileResources />
      </div>
    </ContactProvider>
  );
}

function ServiceRow({ service: s, host }: { service: ListingService; host: string }) {
  const product = s.kind === "product";
  const href = `/${product ? "product" : "service"}/${s.slug}`;
  const facts: [string, string, string | undefined][] = [["tags", "Price", s.price], ["users", "Ages", s.ages], ["map-pin", product ? "Available" : "Where", s.area]];
  const intro = (s.description || "").split(/\n{2,}/)[0];
  return (
    <article className="sp-event sp-split">
      <div className="sp-eventleft">
        <h3 className="sp-eventtitle"><a href={href}>{s.title}</a></h3>
        <span className="sp-eventtype">{s.serviceType}</span>
        <dl className="sp-eventfacts">
          {facts.filter((f) => f[2]).map(([icon, label, value]) => (
            <div key={label}><dt><Icon name={icon} size={18} /><span className="sn-sr">{label}</span></dt><dd>{value}</dd></div>
          ))}
        </dl>
        <div className="sp-eventbuttons"><a className="sn-btn" href={href}>View {product ? "product" : "service"}</a></div>
      </div>
      <div className="sp-eventright">
        <h3>About this {product ? "product" : "service"}</h3>
        <p>{intro || `${host} offers ${product ? "a " : ""}${s.serviceType.toLowerCase()}.`} <a className="sp-eventmore" href={href}>More details</a></p>
      </div>
    </article>
  );
}

function EventRow({ event: e, listingType, slug, recipient }: { event: ProfileEvent; listingType: "club" | "team"; slug: string; recipient: string }) {
  const panel = `contact-${e.key}`;
  const mapUrl = e.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.location)}` : "";
  const facts: [string, string, string | undefined, string?][] = [
    ["users", "Players", e.who],
    ["calendar-days", "Dates", e.when],
    ["clock", "Time", e.time],
    ["tags", "Price", e.price],
    ["map-pin", "Location", e.location, mapUrl],
  ];
  // Every event gets an "About this event" column on the right; without the owner's own text
  // it says who is hosting it and points to the event page (Neil 2026-12-19).
  const kindWord = (e.kind || "special event").toLowerCase();
  const hasRight = true;
  return (
    <article className={`sp-event ${hasRight ? "sp-split" : ""}`}>
      <div className="sp-eventleft">
        <h3 className="sp-eventtitle">{e.href ? <a href={e.href}>{e.title}</a> : e.title}</h3>
        {e.kind && <span className="sp-eventtype">{e.kind}</span>}
        <dl className="sp-eventfacts">
          {facts.filter((f) => f[2]).map(([icon, label, value, url]) => (
            <div key={label}>
              <dt><Icon name={icon} size={18} /><span className="sn-sr">{label}</span></dt>
              <dd>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{value}</a> : value}</dd>
            </div>
          ))}
        </dl>
        <div className="sp-eventbuttons">
          {e.registerUrl && <a className="sn-btn" href={e.registerUrl} target="_blank" rel="noopener noreferrer">Register <Icon name="arrow-up-right" size={17} /></a>}
          <ContactButton panel={panel} className={`sn-btn ${e.registerUrl ? "sn-secondary" : ""}`}>
            <Icon name="mail" size={17} />Contact
          </ContactButton>
        </div>
      </div>
      {hasRight && (
        <div className="sp-eventright">
          <h3>About this event</h3>
          {e.description
            ? e.description.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)
            : <p>{recipient} is hosting {/^[aeiou]/.test(kindWord) ? "an" : "a"} {kindWord}.{" "}
                {e.href ? <a className="sp-eventmore" href={e.href}>Click for more details</a> : <>Use Contact for more details.</>}</p>}
          {e.description && e.href && <p><a className="sp-eventmore" href={e.href}>More details</a></p>}
          {e.flyer && (
            <a className="sp-flyer" href={e.flyer} target="_blank" rel="noopener noreferrer" aria-label={`Open the ${e.title} flyer full size`}>
              <img src={e.flyer} alt={`${e.title} flyer`} loading="lazy" />
              <span>View flyer</span>
            </a>
          )}
          {e.website && e.website !== e.registerUrl && (
            <a className="sn-btn sn-secondary sp-visit" href={e.website} target="_blank" rel="noopener noreferrer"><Icon name="globe" size={18} />Visit website</a>
          )}
        </div>
      )}
      <div className="sp-eventpanel">
        <ContactPanel
          id={panel}
          listingType={listingType}
          slug={slug}
          recipient={recipient}
          eventTitle={[e.title, e.when].filter(Boolean).join(" · ")}
          subline={[e.title, e.when].filter(Boolean).join(" · ")}
        />
      </div>
    </article>
  );
}

/** Soccer Near Me resources: featured articles from the blog feed. */
export async function ProfileResources() {
  // The design's three family articles; the newest posts fill in if any is unpublished.
  // "7 best training apps" is always first (Neil 2026-12-19), then two family articles.
  const PINNED = ["best-soccer-training-apps-for-kids-2027", "questions-before-joining-club", "hidden-problem-overcrowded-soccer-practices"];
  let articles: { slug: string; title: string; category?: string; coverImage?: string }[] = [];
  try {
    const pinned = (await Promise.all(PINNED.map((s) => getBlogPostBySlug(s).catch(() => null)))).filter((p): p is NonNullable<typeof p> => !!p);
    const fill = pinned.length < 3 ? (await getBlogPosts()).filter((p) => !pinned.some((l) => l.slug === p.slug)) : [];
    articles = [...pinned, ...fill].slice(0, 3);
  } catch {
    articles = [];
  }
  return (
    <aside className="sp-family" aria-label="From Soccer Near Me">
      <div className="sn-wrap">
        {articles.length > 0 && (
          <>
            <div className="sp-familytitle">
              <h2>Featured articles</h2>
              <a className="sn-arrow" href="/blog">All articles <Icon name="arrow-right" size={17} /></a>
            </div>
            <div className="sp-stories">
              {articles.map((a) => (
                <a key={a.slug} className={`sp-story ${realImage(a.coverImage) ? "sp-hasimg" : ""}`} href={`/blog/${a.slug}`}>
                  {realImage(a.coverImage) && <img src={realImage(a.coverImage)!} alt="" loading="lazy" />}
                  <div>
                    {a.category && <small>{a.category}</small>}
                    <h3>{a.title}</h3>
                  </div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

/** Owner-supplied photos and video. Visitors see it only when something was added; the owner
 *  always sees it with a link to the existing photo/video editor (Edit listing). */
export function ProfileMedia({ listingType, listingId, name, photos, video }: {
  listingType: "club" | "team"; listingId: string; name: string; photos: ReactNode | null; video: ReactNode | null;
}) {
  const edit = `/dashboard?editType=${listingType}&editId=${encodeURIComponent(listingId)}`;
  const link = (label: string) => (
    <OwnerOnly listingType={listingType} listingId={listingId}>
      <a className="sp-ownerlink" href={edit}><Icon name="camera" size={16} />{label}</a>
    </OwnerOnly>
  );
  if (!photos && !video) return null; // nothing to show; owners add photos from the owner bar
  return (
    <section className="sp-block" id="photos">
      <div className="sp-blockhead"><h2>{photos && video ? "Photos & video" : photos ? "Photos" : "Video"}</h2>{link("Add photos or video")}</div>
      {photos}
      {video && <div className={photos ? "mt-3" : ""}>{video}</div>}
    </section>
  );
}
