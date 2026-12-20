import { pageMeta } from "@/lib/og";
import { getAstArticles } from "@/lib/ast-articles";
import { AstArticleIndex } from "@/components/ast-article-summary";

export const revalidate = 86400;

export const metadata = pageMeta(
  "/articles",
  "Youth Soccer Articles for Parents & Players | Soccer Near Me",
  "Short summaries of Anytime Soccer Training's guides on home training, ball mastery, gear and player development, with links to every full article.",
);

export default async function ArticlesPage() {
  const articles = await getAstArticles();
  return (
    <div className="bg-[#f6f9fc]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="text-3xl md:text-4xl font-bold text-[#0f3154]">Youth soccer articles</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Short versions of Anytime Soccer Training&rsquo;s guides for soccer parents and players. Each one links to the full article.</p>
        <div className="mt-8">
          <AstArticleIndex articles={articles} />
        </div>
      </div>
    </div>
  );
}
