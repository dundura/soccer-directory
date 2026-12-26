// myguestplayers.com/promotion-and-relegation (PREVIEW 2026-12-25, waiting for Neil's OK): the sign-up page for the free
// ebook "The case for and against promotion and relegation in US soccer." Campaign headline "Moving up, moving down."
// Design: the ChatGPT pack (ProRel v7), on the site's own header and footer. Hero = headline, button and book only
// (Neil: no hero sub text). The button opens the shared guide sign-up (ProRelSignupButton -> /api/mgp-guide, guide
// "pro-rel"): email 1 sends the PDF, the one-page summary, the FAQ and the read-online link, then emails 2-5 follow.
// Book files: public/guides/prorel/ (stable names; a new version of the book replaces the files).
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { ProRelSignupButton } from "@/components/mgp/guest-guide";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { PROREL_COVER, PROREL_DIR } from "@/lib/prorel-book";
import { ProRelPreview } from "./preview";
import "./prorel.css";

const URL_ = `${MGP_ORIGIN}/promotion-and-relegation`;
const TITLE = "Promotion and Relegation in US Soccer | Free Parent Guide";
const DESC = "Read Neil Crawford's free guide to promotion and relegation, MLS, the USL and the paths young players can take from rec to pro.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESC,
  alternates: { canonical: URL_ },
  openGraph: { title: TITLE, description: DESC, url: URL_, siteName: "MyGuestPlayers", type: "website", images: [{ url: `${MGP_ORIGIN}${PROREL_COVER}`, width: 900, height: 1200, alt: "The case for and against promotion and relegation in US soccer. By Neil Crawford." }] },
};

export default function ProRelPage() {
  return (
    <MgpPage bare>
      <div className="prl">
        <section className="prl-hero">
          <div className="prl-wrap">
            <div className="prl-copy">
              <h1>Moving up,<br /><em>moving down.</em></h1>
              <ProRelSignupButton className="prl-cta">Get the free ebook <span aria-hidden="true">→</span></ProRelSignupButton>
            </div>
            <div className="prl-book">
              <img src={PROREL_COVER} width={900} height={1200} alt="The case for and against promotion and relegation in US soccer. By Neil Crawford." fetchPriority="high" />
            </div>
          </div>
        </section>
        <section className="prl-inside">
          <div className="prl-wrap">
            <div className="prl-text">
              <h2>From rec to <em>pro.</em></h2>
              <p className="prl-lead">What if winning your league meant moving up a division? See what the USL has planned, why MLS works differently and what it could mean for your child.</p>
              <ul>
                <li>A one-page summary of both sides of the debate.</li>
                <li>11 Quick facts pages with costs and weekly schedules.</li>
                <li>Questions to ask before your child changes teams.</li>
              </ul>
              <p className="prl-meta">97 pages · PDF · Free for soccer families</p>
              <div className="prl-actions">
                <ProRelSignupButton className="prl-cta">Get the free ebook <span aria-hidden="true">→</span></ProRelSignupButton>
                <ProRelPreview />
              </div>
            </div>
            <div className="prl-stack" aria-hidden="true">
              <img src={`${PROREL_DIR}/summary.png`} width={750} height={1000} alt="" loading="lazy" />
              <img src={`${PROREL_DIR}/rec.png`} width={750} height={1000} alt="" loading="lazy" />
            </div>
          </div>
        </section>
      </div>
    </MgpPage>
  );
}
