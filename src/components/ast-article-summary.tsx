import { articleDateLabel, fullArticleUrl, type AstArticle } from "@/lib/ast-articles";
import { MGP_AUTHOR } from "@/lib/mgp-metadata";

/**
 * Short version of an Anytime Soccer Training article (Neil 2026-12-20). Same body on
 * Soccer Near Me and MyGuestPlayers; each site wraps it in its own header and styling.
 * It gives the gist and the article's outline, then sends the reader to the full post.
 */
export function AstArticleSummary({ article, site, related }: { article: AstArticle; site: "soccer-near-me" | "myguestplayers"; related: AstArticle[] }) {
  const href = fullArticleUrl(article, site);
  const date = articleDateLabel(article.date);
  // The intro often repeats the excerpt's opening; show it only when it adds something.
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 60);
  const showIntro = !!article.intro && (!article.excerpt || norm(article.intro) !== norm(article.excerpt));
  // On MyGuestPlayers the brand is the author (Neil 2026-12-24); Soccer Near Me keeps Neil.
  const mgp = site === "myguestplayers";
  const byline = mgp ? MGP_AUTHOR.name : "Neil Crawford";
  const list = article.headings.length ? article.headings : article.points ?? [];
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt || article.intro,
    datePublished: article.date,
    image: article.image ?? undefined,
    author: mgp
      ? { "@type": "Organization", name: MGP_AUTHOR.name, url: MGP_AUTHOR.url, logo: { "@type": "ImageObject", url: MGP_AUTHOR.logo } }
      : { "@type": "Person", name: "Neil Crawford" },
    publisher: { "@type": "Organization", name: "Anytime Soccer Training", url: "https://www.anytime-soccer.com" },
    isBasedOn: article.url,
  };

  return (
    <article className="text-[#0f3154]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <p className="text-xs font-bold uppercase tracking-wider text-[#dc373e]">Article summary · Anytime Soccer Training</p>
      <h1 className="mt-2 text-3xl md:text-4xl font-bold leading-tight">{article.title}</h1>
      <p className="mt-2 text-sm text-slate-500">By {byline}{date ? ` · ${date}` : ""}</p>

      {article.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={article.image} alt="" className="mt-6 w-full max-h-[380px] rounded-2xl object-cover" loading="eager" />
      )}

      <h2 className="mt-8 text-xl font-bold">Quick summary</h2>
      {article.excerpt && <p className="mt-2 text-lg leading-relaxed">{article.excerpt}</p>}
      {showIntro && <p className="mt-3 leading-relaxed text-slate-700">{article.intro}</p>}

      {list.length > 0 && (
        <>
          <h2 className="mt-8 text-xl font-bold">{article.headings.length ? "What the full article covers" : "Key points"}</h2>
          <ul className="mt-3 space-y-2">
            {list.map((h) => (
              <li key={h} className="flex gap-3 leading-snug">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#dc373e]" aria-hidden="true" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-8 rounded-2xl bg-[#eef3f9] p-6 text-center">
        <p className="text-lg font-bold">This is the short version.</p>
        <p className="mt-1 text-slate-600">Read the full article on Anytime Soccer Training.</p>
        <a href={href} className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#dc373e] px-6 py-3 font-bold text-white hover:bg-[#bf2730]">
          Read the full article →
        </a>
      </div>

      {related.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-bold">More articles</h2>
          <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
            {related.map((r) => (
              <li key={r.slug}>
                <a href={`/articles/${r.slug}`} className="block py-3 font-semibold hover:text-[#dc373e]">{r.title}</a>
              </li>
            ))}
          </ul>
          <p className="mt-4"><a href="/articles" className="font-bold text-[#dc373e]">See all articles →</a></p>
        </>
      )}
    </article>
  );
}

/** Up to n other articles sharing a category, newest first, then the newest overall. */
export function relatedArticles(all: AstArticle[], a: AstArticle, n = 5): AstArticle[] {
  const others = all.filter((x) => x.slug !== a.slug);
  const same = others.filter((x) => x.categories.some((c) => a.categories.includes(c)));
  return [...same, ...others.filter((x) => !same.includes(x))].slice(0, n);
}

/** A plain list of every article, for the /articles index on both sites. */
export function AstArticleIndex({ articles }: { articles: AstArticle[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {articles.map((a) => (
        <li key={a.slug}>
          <a href={`/articles/${a.slug}`} className="block h-full rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0f3154]">
            <span className="block font-bold text-[#0f3154] leading-snug">{a.title}</span>
            {a.excerpt && <span className="mt-1 block text-sm text-slate-600 line-clamp-2">{a.excerpt}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
