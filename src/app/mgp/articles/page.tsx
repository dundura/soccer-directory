import { MgpPage } from "@/components/mgp/mgp-ui";
import { mgpMetadata } from "@/lib/mgp-metadata";
import { getAstArticles } from "@/lib/ast-articles";
import { AstArticleIndex } from "@/components/ast-article-summary";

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
  return (
    <MgpPage width="wide">
      <div className="py-6">
        <h1 className="text-3xl md:text-4xl font-bold text-[#0f3154]">Youth soccer articles</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Short versions of Anytime Soccer Training&rsquo;s guides for soccer parents and players. Each one links to the full article.</p>
        <div className="mt-8">
          <AstArticleIndex articles={articles} />
        </div>
      </div>
    </MgpPage>
  );
}
