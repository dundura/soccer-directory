// myguestplayers.com/promotion-and-relegation/read: the pro/rel ebook online, from the HTML book in the ChatGPT pack
// (src/content/prorel/prorel-book.html, rebuilt by src/lib/prorel-book.ts), on the site's own header and footer, with a
// toolbar: Contents, Listen (the blog's read-aloud button), and the PDF, summary and FAQ downloads.
// Gated (Neil 2026-12-25, src/lib/mgp-guide/prorel/access.ts):
//   unlock cookie on this device         -> the book
//   ?k= from a guide email, no cookie    -> "Enter your email to open." (must match the address the link was sent to)
//   nothing                              -> "Get the free ebook." with the sign-up form right here (Neil 2026-12-26:
//                                           a shared link shows the form, not a button to another page)
// The book's HTML is only loaded in the first case, so it is never in the locked page. noindex, not in the sitemap.
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { loadProRelBook } from "@/lib/prorel-book";
import { ProRelSignupForm } from "@/components/mgp/guest-guide";
import { isProRelFile, prorelUnlocked, readProrelAccessToken } from "@/lib/mgp-guide/prorel/access";
import { ProRelToolbar } from "./toolbar";
import "../prorel.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Read online: Promotion and relegation in US soccer | MyGuestPlayers" },
  description: "Neil Crawford's free parent guide to promotion and relegation in US soccer, to read online.",
  alternates: { canonical: `${MGP_ORIGIN}/promotion-and-relegation` },
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ProRelReadPage({ searchParams }: Props) {
  if (await prorelUnlocked()) {
    const book = loadProRelBook();
    return (
      <MgpPage bare>
        <style dangerouslySetInnerHTML={{ __html: book.css }} />
        <ProRelToolbar toc={book.toc} />
        <div className="prb" dangerouslySetInnerHTML={{ __html: `<main>${book.html}</main>` }} />
      </MgpPage>
    );
  }
  const sp = await searchParams;
  const k = one(sp.k);
  const f = one(sp.f);
  const linkOk = !!readProrelAccessToken(k);
  return (
    <MgpPage bare>
      <main className="prg">
        {linkOk ? (
          <form className="prg-card" method="post" action="/api/mgp-guide/prorel-unlock">
            <h1>Enter your email to open.</h1>
            <input type="hidden" name="k" value={k} />
            {isProRelFile(f) ? <input type="hidden" name="f" value={f} /> : null}
            <label htmlFor="prg-email">Email</label>
            <input id="prg-email" name="email" type="email" autoComplete="email" required maxLength={200} />
            <button type="submit">Open the ebook</button>
          </form>
        ) : (
          <div className="prg-card">
            <h1>Get the free ebook.</h1>
            <ProRelSignupForm />
          </div>
        )}
      </main>
    </MgpPage>
  );
}
