// myguestplayers.com/club-guide/<state> (Neil 2026-12-25): one permanent sign-up page per state, from the approved North
// Carolina design (ChatGPT handoff, week 1). Headline, the three bullets, first name + email; the state is fixed by
// the URL. No club list, rankings, popup or nav menu; the About card at the bottom has the only outbound link. Only states in PUBLISHED_GUIDE_STATES
// (src/lib/mgp-guide/club/landing.ts) are live; the rest 404. The form uses the same sign-up as the club search wall:
// the find-your-club-2027 emails for this state (email 1 = the state PDF + a red "Confirm and see every <State>
// club" button, the signed confirm link), which opens /top-soccer-clubs at this state, unlocked.
// Indexed: each page is the one place for its state's guide (Facebook posts link here).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { landingPath, landingState } from "@/lib/mgp-guide/club/landing";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { ClubGuideLandingForm } from "./form";
import "./club-guide.css";

type P = Promise<{ state: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const st = landingState((await params).state);
  if (!st) return {};
  const title = `Free guide: Top-ranked youth soccer clubs in ${st.name} | MyGuestPlayers`;
  const description = `Get the free ${st.name} guide: the top-ranked youth soccer clubs in ${st.name}, clubs by area, and 3 questions to ask before you pick a club.`;
  const url = `${MGP_ORIGIN}${landingPath(st.slug)}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [{ url: st.ogImage, width: st.ogW, height: st.ogH, alt: `${st.name} youth soccer club guide` }] },
    twitter: { card: "summary_large_image", title, description, images: [st.ogImage] },
  };
}

export default async function ClubGuideLanding({ params }: { params: P }) {
  const st = landingState((await params).state);
  if (!st) notFound();
  return (
    <div className={st.black ? "cgl cgl-black" : "cgl"}>
      <main>
        <header className="cgl-hero">
          {/* The white + red wordmark sits on the navy hero; not a link (the About card has the only outbound link). */}
          <div className="cgl-brand"><img src="/guides/club-guide/mgp-wordmark-white.png" width={717} height={144} alt="MyGuestPlayers" /></div>
          <div className="cgl-photos">
            <img className="cgl-match" src={st.hero} width={1536} height={1024} alt="" fetchPriority="high" />
            <img className="cgl-cover" src={st.cover} width={st.coverW} height={st.coverH} alt={`${st.name} youth soccer guide`} />
          </div>
          <div className="cgl-headline">
            <h1>See the top-ranked<br /> youth soccer clubs in<br /> <em style={st.accent ? { color: st.accent } : undefined}>{st.name}.</em></h1>
            {st.crests.length > 0 && (
              <div className="cgl-crests" role="group" aria-label="Featured clubs">
                {st.crests.map((c) => <img key={c.src} className={c.tight ? "cgl-crest-tight" : undefined} src={c.src} width={78} height={78} alt={c.alt} />)}
              </div>
            )}
          </div>
        </header>
        <section className="cgl-body">
          <div>
            <h2>Inside the <em>free guide.</em></h2>
            <ul>
              <li>Top-ranked youth soccer clubs in {st.name}</li>
              <li>{st.areas ? `Clubs by area, including ${st.areas}` : `Clubs by area across ${st.name}`}</li>
              <li>3 questions to ask before you pick a club</li>
            </ul>
          </div>
          <div className="cgl-signup"><ClubGuideLandingForm slug={st.slug} name={st.name} /></div>
        </section>
      </main>
      <footer className="cgl-about">
        <div>
          <h3>About MyGuestPlayers</h3>
          <p>We help soccer families find clubs, tournaments and guest playing opportunities for their kids.</p>
        </div>
        <a href="https://myguestplayers.com/">Visit MyGuestPlayers <span aria-hidden="true">→</span></a>
      </footer>
    </div>
  );
}
