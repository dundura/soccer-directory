import { MgpPage } from "@/components/mgp/mgp-ui";
import { mgpMetadata } from "@/lib/mgp-metadata";
import { getAstArticles } from "@/lib/ast-articles";
import { AstArticleIndex } from "@/components/ast-article-summary";
import { ResourceSearch, type ResourceItem } from "@/components/resource-search";
import { resourceText, uniqueValues } from "@/lib/resource-search-utils";

export const revalidate = 86400;

export const metadata = mgpMetadata({
  host: "mgp",
  path: "/articles",
  title: "Youth Soccer Articles for Parents & Players",
  description: "Short summaries of Anytime Soccer Training's guides on home training, ball mastery, gear and player development, with links to every full article.",
  image: "home",
});

export default async function MgpArticlesPage() {
  const articles = await getAstArticles();
  // Search + topic filter (Neil 2026-12-25); the full list stays server-rendered underneath.
  const items: ResourceItem[] = articles.map((a) => ({
    id: a.slug, href: `/articles/${a.slug}`, title: a.title, excerpt: a.excerpt, image: a.image, kind: a.categories?.[0],
    text: resourceText(a.title, a.excerpt, a.categories ?? []), values: { topic: a.categories ?? [] },
  }));
  const topics = uniqueValues(articles.flatMap((a) => a.categories ?? []));
  const filters = topics.length >= 2 ? [{ key: "topic", label: "Topic", allLabel: "All topics", options: topics }] : [];
  return (
    <MgpPage width="wide">
      <div className="py-6">
        <h1 className="text-3xl md:text-4xl font-bold text-[#0f3154]">Youth soccer articles</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Short versions of Anytime Soccer Training&rsquo;s guides for soccer parents and players. Each one links to the full article.</p>
        <div className="mt-8">
          <ResourceSearch items={items} filters={filters} noun="article" nounPlural="articles" placeholder="Search articles">
            <AstArticleIndex articles={articles} />
          </ResourceSearch>
        </div>
      </div>
    </MgpPage>
  );
}
