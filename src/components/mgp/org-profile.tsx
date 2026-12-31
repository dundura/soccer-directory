// One profile template for every directory page (Neil 2026-12-26: "everything is the same"; "they are all
// soccer orgs that offer something"). Same frame as the guest play listing pages (team-listing-view.tsx):
// navy title hero inside the page margins (square logo, name with a red period, red location line, photo on
// the right), then one white card on the left (square image, icon rows, red Contact button, sponsor line,
// alerts) and white cards on the right (About, Upcoming events, guest player spots, the rest).
// OrgFrame is the layout only (ProfileShell uses it for camps, tryouts and trainers); OrgProfile is the full
// club / team profile with owner tools, contact forms, events and guest spots.
// Pages render inside SiteChrome (header and footer already there), so this never uses MgpPage.
import type { ReactNode } from "react";
import { Suspense } from "react";
import type { ProfileEvent } from "@/lib/profile-events";
import { defaultListingImage } from "@/lib/mgp-default-images";
import { Crumbs, realImage, DIRECTORY_ART } from "@/components/snm/cards";
import { SaveButton } from "@/components/snm/saved";
import { ShareLink } from "@/components/snm/share-link";
import { Icon } from "@/components/snm/icon";
import { ContactButton, ContactPanel, ContactProvider, MoreEvents, OwnerBar, OwnerOnly, ArtImg } from "@/components/snm/profile-client";
import { ProfileResources } from "@/components/snm/club-profile";
import { AlertSignup } from "./alert-signup";
import { ClampText } from "./listing-side";
import { monthDay } from "./listing-detail";
import { MGP_DISPLAY_FONT } from "./mgp-ui";
import "./org-profile.css";

export const ORG_PANEL = "profile-contact";
const MGP_RING_LOGO = "/myguestplayers-assets/brand/homepage-ring-logo.png";

export type OrgFact = { icon: string; label: string; value?: ReactNode };

/** Sponsor line + alerts sign-up: the bottom of every side card (same as team-listing-view). */
export function OrgSideFooter() {
  return (
    <>
      <a href="https://www.anytime-soccer.com/?utm_source=myguestplayers&utm_medium=listing&utm_campaign=sponsor" target="_blank" rel="noopener sponsored" className="mg-sponsor">
        Sponsored by <b>Anytime Soccer Training</b>
      </a>
      <Suspense fallback={null}><AlertSignup defaultKind="both" compact side /></Suspense>
    </>
  );
}

/** The thin-icon rows of the side card (empty values left out). */
export function OrgFacts({ facts }: { facts: OrgFact[] }) {
  const shown = facts.filter((f) => f.value !== undefined && f.value !== null && f.value !== false && String(f.value).trim() !== "");
  if (!shown.length) return null;
  return (
    <ul className="mg-facts op-facts">
      {shown.map((f) => (
        <li key={f.label}>
          <Icon name={f.icon} size={16} strokeWidth={1.9} className="mg-li" />
          <span><span className="op-sr">{f.label}: </span>{f.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** Square image on top of the side card, small MyGuestPlayers logo at its bottom-left. */
export function OrgSideImage({ src, fallback, alt, position }: { src?: string | null; fallback: string; alt: string; position?: number }) {
  return (
    <figure className={`mg-sideimg${src ? " op-ownimg" : ""}`}>
      <div className="mg-sideimg-pic">
        {src
          ? <ArtImg src={src} fallback={fallback} alt={alt} style={{ objectPosition: `50% ${position ?? 45}%` }} />
          // eslint-disable-next-line @next/next/no-img-element
          : <img src={fallback} alt="" decoding="async" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="mg-sideimg-logo" src="/myguestplayers-assets/brand/homepage-ring-logo-header.png" alt="MyGuestPlayers" width={717} height={144} decoding="async" />
      </div>
    </figure>
  );
}

/** Layout only: hero, slim top line (breadcrumb + Save/Share), left card, right column. */
export function OrgFrame({ before, title, titleText, sub, pic, picIsLogo = true, heroImage, heroPosition, crumbs, tools, sideImage, side, children, after }: {
  before?: ReactNode;          // above the hero (owner tools bar)
  title: ReactNode;            // the H1 (plain or the owner's inline-edit field)
  titleText: string;
  sub?: ReactNode;             // location, red, under the name
  pic?: string | null;         // square logo left of the name
  picIsLogo?: boolean;         // logos are shown whole (contain), photos fill (cover)
  heroImage: string;
  heroPosition?: number;
  crumbs?: ReactNode;
  tools?: ReactNode;
  sideImage?: ReactNode;
  side: ReactNode;
  children: ReactNode;
  after?: ReactNode;           // full width below (featured articles)
}) {
  const dot = !/[.!?)]$/.test(titleText.trim());
  return (
    <div className={`sn-page sp-page op ${MGP_DISPLAY_FONT}`}>
      {before}
      <section className={`mg-thero op-hero${dot ? " op-dot" : ""}`} aria-labelledby="listingTitle">
        <div className="mg-thero-img" aria-hidden="true">
          <ArtImg src={heroImage} alt="" priority style={{ objectPosition: `50% ${heroPosition ?? 45}%` }} />
        </div>
        <div className="mg-wrap mg-thero-inner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={`mg-thero-pic${picIsLogo ? " op-logo" : ""}`} src={pic || MGP_RING_LOGO} alt="" decoding="async" />
          <div className="mg-thero-txt" id="listingTitle">
            {typeof title === "string" ? <h1>{title}</h1> : title}
            {sub ? <p className="mg-thero-loc">{sub}</p> : null}
          </div>
        </div>
      </section>
      <div className="mg-wrap mg-dbody">
        {(crumbs || tools) && <div className="mg-dtop op-top">{crumbs}{tools && <div className="op-tools sn-profiletools">{tools}</div>}</div>}
        <div className="mg-split">
          <aside className="mg-sidecol mg-lcard" aria-label="Details">
            {sideImage}
            <div className="mg-side">{side}</div>
          </aside>
          <div className="mg-dmain op-main">{children}</div>
        </div>
      </div>
      {after}
    </div>
  );
}

function eventLi(e: ProfileEvent, listingType: "club" | "team", slug: string, recipient: string) {
  const panel = `contact-${e.key}`;
  const date = monthDay(e.start, e.when);
  const meta = [e.when, e.location].filter(Boolean).join(" · ");
  const sub = [e.kind, e.who, e.time, e.price].filter(Boolean).join(" · ");
  return (
    <li key={e.key}>
      <b className="mg-ev-date">{date ? <>{date.month}<strong>{date.day}</strong></> : <Icon name="calendar-days" size={22} />}</b>
      <div className="mg-ev-body">
        <strong>{e.href ? <a href={e.href}>{e.title}</a> : e.title}</strong>
        {meta && <span>{meta}</span>}
        {sub && <span className="mg-ev-sub">{sub}</span>}
        {e.description && <span className="mg-ev-sub op-evdesc">{e.description}</span>}
        {e.flyer && <a className="mg-ev-sub op-evlink" href={e.flyer} target="_blank" rel="noopener noreferrer">View flyer ↗</a>}
        <div className="op-evpanel">
          <ContactPanel id={panel} listingType={listingType} slug={slug} recipient={recipient}
            eventTitle={[e.title, e.when].filter(Boolean).join(" · ")} subline={[e.title, e.when].filter(Boolean).join(" · ")} />
        </div>
      </div>
      <div className="mg-ev-act">
        {e.registerUrl && <a className="mg-ev-btn" href={e.registerUrl} target="_blank" rel="noopener noreferrer">Register ↗</a>}
        <ContactButton panel={panel} className={e.registerUrl ? "op-evcontact" : "mg-ev-btn"} icon="none">Contact</ContactButton>
        {e.href && !e.registerUrl && <a className="op-evcontact" href={e.href}>Details ›</a>}
      </div>
    </li>
  );
}

export type GuestSpot = { id: string; slug: string; title: string; eventName?: string; eventDates?: string; ageGroup?: string; position?: string };

/** Club and team profile in the shared template. Owner tools, inline editing, contact forms, events,
 *  guest spots and owner content all work as before; only the layout changed. */
export function OrgProfile({
  listingType, listingId, slug, nameText, title, location, logo, photo, photoPosition, useDirectoryArt, tagline,
  facts, events, aboutTitle, about, aboutVideo, guestSpots, guestPostHref, website, ownerId, crumbs, save, shareUrl, side, announcements, children,
}: {
  listingType: "club" | "team";
  listingId: string;
  slug: string;
  nameText: string;
  title: ReactNode;
  location?: string;
  logo?: string | null;
  photo?: string | null;
  photoPosition?: number;
  useDirectoryArt?: boolean;
  tagline?: ReactNode;
  facts: OrgFact[];
  events: ProfileEvent[];
  aboutTitle: string;
  about?: ReactNode;
  aboutVideo?: ReactNode;
  guestSpots: GuestSpot[];
  /** Owner's "Add guest player spot" link (the guest play listing form, linked to this team). */
  guestPostHref: string;
  website?: string | null;
  ownerId: string | null;
  crumbs: [string, string?][];
  save: { href: string; name: string; kind?: string; place?: string; image?: string | null };
  shareUrl: string;
  side?: ReactNode;            // owner posts, under the side card's rows
  announcements?: ReactNode;   // owner announcements, above About (Neil 2026-12-31)
  children?: ReactNode;        // owner content: photos, teams, news, fundraiser, sponsors
}) {
  const ownCover = realImage(photo);
  const ownCrest = realImage(logo);
  const art = useDirectoryArt === true;
  const path = `/${listingType}s/${slug}`;
  const hint = `${nameText} ${save.place || ""}`;
  const cover = ownCover || (art ? DIRECTORY_ART.banner : null);
  const crest = ownCrest || (art ? DIRECTORY_ART.logo : null);
  const noun = listingType === "club" ? "club" : "team";
  const first = events.slice(0, 3);
  const rest = events.slice(3);
  const q = `type=${listingType}&id=${encodeURIComponent(listingId)}&slug=${encodeURIComponent(slug)}`;

  const ownerAdd = (
    <OwnerOnly listingType={listingType} listingId={listingId}>
      <div className="op-owneradd">
        <a href={`/event/new?${q}`}><Icon name="plus" size={16} />Add tryout / event</a>
        <a href={guestPostHref}><Icon name="user-round-plus" size={16} />Add guest player spot</a>
      </div>
    </OwnerOnly>
  );

  return (
    <ContactProvider>
      <OrgFrame
        before={<OwnerBar listingType={listingType} listingId={listingId} slug={slug} name={nameText} ownerId={ownerId} />}
        title={title}
        titleText={nameText}
        sub={location}
        pic={crest || cover}
        picIsLogo={!!crest}
        heroImage={cover || defaultListingImage(path, "inner", hint)}
        heroPosition={ownCover ? photoPosition ?? 45 : 50}
        crumbs={<Crumbs items={crumbs} />}
        tools={<><SaveButton item={save} withText /><ShareLink url={shareUrl} title={save.name} /></>}
        sideImage={<OrgSideImage src={cover} fallback={defaultListingImage(path, "thumb", hint)} alt={nameText} position={ownCover ? photoPosition ?? 45 : 50} />}
        side={(
          <>
            <OrgFacts facts={facts} />
            <ContactButton panel={ORG_PANEL} scroll icon="none" className="mg-btn mg-primary">Contact {noun}</ContactButton>
            {(guestSpots.length > 0 || website) && (
              <div className="mg-sidelinks">
                {guestSpots.length > 0 && <a href="#guest-spots">Guest player spots ({guestSpots.length}) ›</a>}
                {website && <a href={website} target="_blank" rel="noopener noreferrer">Visit website ↗</a>}
              </div>
            )}
            <OrgSideFooter />
            {side}
          </>
        )}
        after={<ProfileResources />}
      >
        <ContactPanel id={ORG_PANEL} listingType={listingType} slug={slug} recipient={nameText} subline={`Send a message to ${nameText}. They reply by email.`} />

        {ownerAdd}

        {announcements}

        {(about || aboutVideo || tagline) && (
          <section className="mg-about" aria-labelledby="mg-about-h">
            <h2 id="mg-about-h" className="mg-disp">{aboutTitle}</h2>
            {tagline && <div className="op-tagline">{tagline}</div>}
            {about && <div className="mg-about-text op-abouttext"><ClampText lines={24}>{about}</ClampText></div>}
            {aboutVideo ? <div className="op-video">{aboutVideo}</div> : (
              <OwnerOnly listingType={listingType} listingId={listingId}>
                <a className="sp-ownerlink op-video" href={`/dashboard?editType=${listingType}&editId=${encodeURIComponent(listingId)}`}><Icon name="square-play" size={16} />Add your own video</a>
              </OwnerOnly>
            )}
          </section>
        )}

        {events.length > 0 && (
          <section id="events" className="mg-events scroll-mt-24" aria-labelledby="mg-events-h">
            <h2 id="mg-events-h" className="mg-disp">Upcoming events</h2>
            <ul>{first.map((e) => eventLi(e, listingType, slug, nameText))}</ul>
            {rest.length > 0 && (
              <MoreEvents count={rest.length}>
                <ul>{rest.map((e) => eventLi(e, listingType, slug, nameText))}</ul>
              </MoreEvents>
            )}
          </section>
        )}

        {guestSpots.length > 0 && (
          <section id="guest-spots" className="mg-events op-spots scroll-mt-24" aria-labelledby="op-spots-h">
            <h2 id="op-spots-h" className="mg-disp">Guest player spots</h2>
            <ul>
              {guestSpots.map((g) => {
                const date = monthDay(null, g.eventDates);
                return (
                  <li key={g.id}>
                    <b className="mg-ev-date">{date ? <>{date.month}<strong>{date.day}</strong></> : <Icon name="users" size={22} />}</b>
                    <div className="mg-ev-body">
                      <strong><a href={`/guest-play/posts/${g.slug}`}>{g.eventName || g.title}</a></strong>
                      {[g.eventDates, g.ageGroup, g.position].filter(Boolean).length > 0 && <span>{[g.eventDates, g.ageGroup, g.position].filter(Boolean).join(" · ")}</span>}
                    </div>
                    <div className="mg-ev-act"><a className="mg-ev-btn" href={`/guest-play/posts/${g.slug}`}>Request to play</a></div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="op-owner">{children}</div>
      </OrgFrame>
    </ContactProvider>
  );
}
