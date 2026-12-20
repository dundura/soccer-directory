import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAstArticle, getAstArticles, summaryDescription } from "@/lib/ast-articles";
import { AstArticleSummary, relatedArticles } from "@/components/ast-article-summary";

// Short versions of anytime-soccer.com articles (Neil 2026-12-20). Built on first visit, then cached.
export const revalidate = 86400;
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getAstArticle(slug);
  if (!a) return {};
  const { ogMeta } = await import("@/lib/og");
  return ogMeta(`${a.title} (Summary) | Soccer Near Me`, summaryDescription(a), a.image ?? undefined, `/articles/${slug}`);
}

export default async function ArticleSummaryPage({ params }: Props) {
  const { slug } = await params;
  const all = await getAstArticles();
  const a = all.find((x) => x.slug === slug);
  if (!a) notFound();
  return (
    <div className="bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <a href="/articles" className="text-sm text-slate-500 hover:text-[#0f3154]">← All articles</a>
        <div className="mt-4">
          <AstArticleSummary article={a} site="soccer-near-me" related={relatedArticles(all, a)} />
        </div>
      </div>
    </div>
  );
}
