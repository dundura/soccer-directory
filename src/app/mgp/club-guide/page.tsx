// myguestplayers.com/club-guide (Neil 2026-12-25: "it will be a dropdown and that's the book they get"): the Find Your
// Club sign-up on its own, for Facebook posts and ads. Headline + the state's guide cover + first name, email and a state
// dropdown; the state picked is the PDF they get. ?state=north-carolina picks the state first (cover, headline, share
// preview). Same sign-up as the club search wall: the find-your-club-2027 emails plus "Confirm my email", whose link
// opens /top-soccer-clubs at their state, unlocked. Nothing else on the page. noindex: a form page with no content of its
// own (the lists live on /top-soccer-clubs); links from it are still followed.
import type { Metadata } from "next";
import { US_STATES } from "@/lib/best-fit/shared";
import { clubStateSlug } from "@/lib/mgp-guide/club/sequence";
import { ClubGuideSignup } from "@/components/mgp/guest-guide";
import { MgpHostProvider } from "@/components/mgp/mgp-host";
const MGP_BRAND_SRC = "/myguestplayers-assets/v2/brand-520.png"; // same as the site header
import "./club-guide.css";

type SP = Promise<Record<string, string | string[] | undefined>>;
const STATES = US_STATES.slice(0, 51).map(([code, n]) => ({ code, n: code === "DC" ? "Washington, DC" : n, slug: clubStateSlug(n) }));

function stateFrom(v: string | string[] | undefined) {
  const s = (Array.isArray(v) ? v[0] : v || "").trim().toLowerCase();
  return STATES.find((o) => o.slug === s || o.code.toLowerCase() === s) ?? null;
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const st = stateFrom((await searchParams).state);
  const title = st ? `Free guide: Top youth soccer clubs in ${st.n} | MyGuestPlayers` : "Free guide: Top youth soccer clubs in your state | MyGuestPlayers";
  const description = st
    ? `Get the free ${st.n} club guide: the top-ranked youth soccer clubs in ${st.n}, their leagues and websites, and how to pick one.`
    : "Get the free club guide for your state: the top-ranked youth soccer clubs, their leagues and websites, and how to pick one.";
  const image = st ? `/guides/find-your-club/covers/${st.slug}.webp` : "/guides/find-your-club-cover.webp";
  const url = `https://myguestplayers.com/club-guide${st ? `?state=${st.slug}` : ""}`;
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: true },
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [{ url: image, width: 440, height: 569 }] },
    twitter: { card: "summary", title, description, images: [image] },
  };
}

export default async function ClubGuidePage({ searchParams }: { searchParams: SP }) {
  const st = stateFrom((await searchParams).state);
  return (
    <MgpHostProvider>
      <div className="cg-page">
        <header className="cg-top">
          <a href="/" aria-label="MyGuestPlayers home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={MGP_BRAND_SRC} width={190} height={38} alt="MyGuestPlayers" />
          </a>
        </header>
        <main className="cg-main">
          <ClubGuideSignup initialState={st?.slug ?? ""} />
        </main>
        <footer className="cg-foot">
          <a href="/privacy">Privacy</a> · <a href="/contact">Contact</a> · © MyGuestPlayers
        </footer>
      </div>
    </MgpHostProvider>
  );
}
