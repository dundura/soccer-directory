// Team profile layout for /teams/[slug] (Neil 2026-12-25: "these all need to be updated to look nice").
// Navy hero that fades into the team photo (no hard edge), crest, name, chips, the existing CTAs; then a
// main column (events, guest spots, About, owner content) beside a "Team details." card. Clubs keep
// ClubTeamProfile (src/components/snm/club-profile.tsx); this reuses its pieces so contact forms,
// events, owner tools and saving work exactly the same.
import type { ReactNode } from "react";
import { ReadMore } from "@/components/snm/read-more";
import type { ProfileEvent } from "@/lib/profile-events";
import { Crumbs, realImage, DIRECTORY_ART } from "@/components/snm/cards";
import { SaveButton } from "@/components/snm/saved";
import { ShareLink } from "@/components/snm/share-link";
import { Icon } from "@/components/snm/icon";
import { ContactButton, ContactPanel, ContactProvider, MoreEvents, OwnerBar, OwnerOnly, ArtImg } from "@/components/snm/profile-client";
import { EventRow, ProfileResources } from "@/components/snm/club-profile";
import "./team-profile.css";

const PROFILE_PANEL = "profile-contact";

export type TeamChip = { icon: string; label: string; value?: string | null };
export type TeamDetail = { icon: string; label: string; value: ReactNode };

function initials(name: string) {
  return name.split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

export function TeamProfile({
  listingId, slug, nameText, title, logo, photo, photoPosition, tagline, chips, events, about, aboutVideo,
  details, side, guestSpots, website, ownerId, crumbs, save, shareUrl, children, useDirectoryArt,
}: {
  listingId: string;
  slug: string;
  nameText: string;
  title: ReactNode;               // the H1 (inline-editable for owners)
  logo?: string | null;
  photo?: string | null;
  photoPosition?: number;
  tagline?: ReactNode;
  chips: TeamChip[];
  events: ProfileEvent[];
  about?: ReactNode;
  aboutVideo?: ReactNode;
  details: TeamDetail[];
  side?: ReactNode;               // owner posts, under the details card
  guestSpots?: ReactNode;         // open guest player requests (shown first in the main column)
  website?: string | null;
  ownerId: string | null;
  crumbs: [string, string?][];
  save: { href: string; name: string; kind?: string; place?: string; image?: string | null };
  shareUrl: string;
  children?: ReactNode;           // owner content: announcements, photos, news, fundraiser, sponsors
  useDirectoryArt?: boolean;
}) {
  const ownCover = realImage(photo);
  const ownCrest = realImage(logo);
  const art = useDirectoryArt === true;
  const cover = ownCover || (art ? DIRECTORY_ART.banner : null);
  const crest = ownCrest || (art ? DIRECTORY_ART.logo : null);
  const shownChips = chips.filter((c) => c.value && String(c.value).trim());
  const first = events.slice(0, 3);
  const rest = events.slice(3);
  const mono = initials(nameText);

  return (
    <ContactProvider>
      <div className="sn-page sp-page tp">
        <OwnerBar listingType="team" listingId={listingId} slug={slug} name={nameText} ownerId={ownerId} />

        <div className="sn-wrap sp-bar sp-bartop">
          <Crumbs items={crumbs} />
          <div className="sn-profiletools">
            <SaveButton item={save} withText />
            <ShareLink url={shareUrl} title={save.name} />
          </div>
        </div>

        <section className={`tp-hero${cover ? "" : " tp-nophoto"}`} aria-labelledby="listingTitle">
          {cover && (
            <div className="tp-heroimg">
              <ArtImg
                src={cover}
                fallback={art && ownCover ? DIRECTORY_ART.banner : undefined}
                priority
                style={{ objectPosition: `50% ${ownCover ? photoPosition ?? 45 : 50}%` }}
              />
            </div>
          )}
          <div className="sn-wrap tp-heroin">
            <div className="tp-identity">
              <div className={`tp-crest${crest ? "" : " tp-mono"}`}>
                {crest
                  ? <ArtImg src={crest} alt={ownCrest ? `${nameText} logo` : ""} fallback={art && ownCrest ? DIRECTORY_ART.logo : undefined} />
                  : <span aria-hidden="true">{mono || <Icon name="shield" size={30} />}</span>}
              </div>
              <div id="listingTitle" className="tp-title">{title}</div>
            </div>
            {tagline && <div className="tp-tagline">{tagline}</div>}
            {shownChips.length > 0 && (
              <ul className="tp-chips">
                {shownChips.map((c) => (
                  <li key={c.label}><Icon name={c.icon} size={16} /><span className="sn-sr">{c.label}: </span>{c.value}</li>
                ))}
              </ul>
            )}
            <div className="tp-ctas">
              <ContactButton panel={PROFILE_PANEL} scroll icon="down" className="sn-btn">Contact team</ContactButton>
              {guestSpots && <a className="tp-btnghost" href="#guest-spots">Guest player spots</a>}
              {website && <a className="tp-btnghost" href={website} target="_blank" rel="noopener noreferrer"><Icon name="globe" size={18} />Visit website</a>}
            </div>
          </div>
        </section>

        <div className="sn-wrap tp-body">
          <aside className="tp-side">
            {/* Square team photo above the details, like the listing pages (Neil 2026-12-26). */}
            {cover && (
              <div className="tp-sqimg">
                <ArtImg src={cover} alt={nameText} fallback={art && ownCover ? DIRECTORY_ART.banner : undefined} style={{ objectPosition: `50% ${ownCover ? photoPosition ?? 45 : 50}%` }} />
              </div>
            )}
            {details.length > 0 && (
              <section className="tp-card tp-details" aria-labelledby="tp-details-h">
                <h2 id="tp-details-h">Team details.</h2>
                <dl>
                  {details.map((d) => (
                    <div key={d.label}>
                      <dt><Icon name={d.icon} size={18} /><span>{d.label}</span></dt>
                      <dd>{d.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {side}
          </aside>

          <div className="tp-main">
            {guestSpots && <section className="tp-card tp-spots" id="guest-spots" aria-labelledby="tp-spots-h">{guestSpots}</section>}

            {events.length > 0 && (
              <section className="tp-card sp-events" id="events" aria-labelledby="sp-events-h">
                <h2 id="sp-events-h" className="sp-eventshead">Upcoming events.</h2>
                {first.map((e) => <EventRow key={e.key} event={e} listingType="team" slug={slug} recipient={nameText} />)}
                {rest.length > 0 && (
                  <MoreEvents count={rest.length}>
                    {rest.map((e) => <EventRow key={e.key} event={e} listingType="team" slug={slug} recipient={nameText} />)}
                  </MoreEvents>
                )}
              </section>
            )}

            {(about || aboutVideo) ? (
              <section className="tp-card tp-about" aria-labelledby="tp-about-h">
                <h2 id="tp-about-h">About the team.</h2>
                {about && <ReadMore>{about}</ReadMore>}
                {aboutVideo ? <div className="tp-video">{aboutVideo}</div> : (
                  <OwnerOnly listingType="team" listingId={listingId}>
                    <a className="sp-ownerlink tp-video" href={`/dashboard?editType=team&editId=${encodeURIComponent(listingId)}`}><Icon name="square-play" size={16} />Add your own video</a>
                  </OwnerOnly>
                )}
              </section>
            ) : null}

            <div className="tp-owner">{children}</div>

            <ContactPanel
              id={PROFILE_PANEL}
              listingType="team"
              slug={slug}
              recipient={nameText}
              subline={`Send a message to ${nameText}. They reply by email.`}
            />
          </div>
        </div>

        <ProfileResources />
      </div>
    </ContactProvider>
  );
}
