// myguestplayers.com/promotion-and-relegation (PREVIEW, waiting for Neil's OK): the sign-up page for the free ebook on
// promotion and relegation in US soccer. Page title and main headline: "Moving up, moving down." (Neil 2026-12-25).
// Design: ChatGPT's Moving-Up-Moving-Down-Signup.html (Downloads), on the site's own header and footer: the hero is the
// design's one banner image (headline, book and fans photo are in the image; the <h1> is the image with the headline as
// its alt text), then "Inside the free ebook." with three points next to the inline sign-up form (first name, email,
// "Send me the ebook"; then "Check your inbox."). The form is the shared guide sign-up (ProRelSignupForm ->
// /api/mgp-guide, guide "pro-rel"): email 1 sends signed links to the PDF and the read-online page (the book only opens
// for the address it was sent to: src/lib/mgp-guide/prorel/access.ts), then
// emails 2-5 follow.
// Image: public/guides/prorel/signup-hero.webp (taken out of the design file, 1200x630).
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { ProRelSignupForm } from "@/components/mgp/guest-guide";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { PROREL_DIR } from "@/lib/prorel-book-paths";
import "./prorel.css";

const URL_ = `${MGP_ORIGIN}/promotion-and-relegation`;
const TITLE = "Moving up, moving down. | MyGuestPlayers";
const DESC = "Neil Crawford's free ebook for soccer parents: promotion and relegation in US soccer, how MLS and the USL organize their leagues, and what it could mean for youth players and families.";
const HERO = `${PROREL_DIR}/signup-hero.webp`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESC,
  alternates: { canonical: URL_ },
  openGraph: { title: "Moving up, moving down.", description: DESC, url: URL_, siteName: "MyGuestPlayers", type: "website", images: [{ url: `${MGP_ORIGIN}${PROREL_DIR}/share-square.jpg`, width: 1080, height: 1080, alt: "Moving up, moving down." }] },
  twitter: { card: "summary_large_image", title: "Moving up, moving down.", description: DESC, images: [`${MGP_ORIGIN}${PROREL_DIR}/share-square.jpg`] },
};

export default function ProRelPage() {
  return (
    <MgpPage bare>
      <main className="prl">
        <h1><img src={HERO} width={1200} height={630} alt="Moving up, moving down." fetchPriority="high" /></h1>
        <div className="prl-inside">
          <div>
            <h2>Inside the <span>free ebook.</span></h2>
            <p>How MLS and the USL organize their leagues</p>
            <p>What clubs could gain and what they risk</p>
            <p>What it could mean for youth players and families</p>
          </div>
          <ProRelSignupForm />
        </div>
      </main>
    </MgpPage>
  );
}
