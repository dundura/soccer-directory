// myguestplayers.com/promotion-and-relegation/read (PREVIEW 2026-12-25): the pro/rel ebook online, from the HTML book
// in the ChatGPT pack (src/content/prorel/prorel-book.html, rebuilt by src/lib/prorel-book.ts), on the site's own header
// and footer, with a toolbar: Contents, Listen (the blog's read-aloud button), and the PDF, summary and FAQ downloads.
// Access: the same as the PDF. The guide PDFs are public files under /guides (the email links straight to them, like
// every other MyGuestPlayers guide), so this page is public too, but noindex and not in the sitemap: people get here
// from the email, and the sign-up page stays the one page search engines show for the book.
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { loadProRelBook } from "@/lib/prorel-book";
import { ProRelToolbar } from "./toolbar";
import "../prorel.css";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: { absolute: "Read online: Promotion and relegation in US soccer | MyGuestPlayers" },
  description: "Neil Crawford's free parent guide to promotion and relegation in US soccer, to read online.",
  alternates: { canonical: `${MGP_ORIGIN}/promotion-and-relegation/read` },
  robots: { index: false, follow: true },
};

export default function ProRelReadPage() {
  const book = loadProRelBook();
  return (
    <MgpPage bare>
      <style dangerouslySetInnerHTML={{ __html: book.css }} />
      <ProRelToolbar toc={book.toc} />
      <div className="prb" dangerouslySetInnerHTML={{ __html: `<main>${book.html}</main>` }} />
    </MgpPage>
  );
}
