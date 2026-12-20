import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { getAstArticle, getAstArticles, summaryDescription } from "@/lib/ast-articles";
import { AstArticleSummary, relatedArticles } from "@/components/ast-article-summary";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";

// myguestplayers.com/articles/[slug]: short versions of anytime-soccer.com articles (Neil 2026-12-20).
export const revalidate = 86400;
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getAstArticle(slug);
  if (!a) return {};
  const url = `${MGP_ORIGIN}/articles/${slug}`;
  const title = `${a.title} (Summary) | MyGuestPlayers`;
  const description = summaryDescription(a);
  const images = a.image ? [{ url: a.image, alt: a.title }] : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "article", publishedTime: a.date, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function MgpArticleSummaryPage({ params }: Props) {
  const { slug } = await params;
  const all = await getAstArticles();
  const a = all.find((x) => x.slug === slug);
  if (!a) notFound();
  return (
    <MgpPage>
      <div className="max-w-3xl mx-auto py-6">
        <a href="/articles" className="text-sm text-slate-500 hover:text-[#0f3154]">← All articles</a>
        <div className="mt-4">
          <AstArticleSummary article={a} site="myguestplayers" related={relatedArticles(all, a)} />
        </div>
      </div>
    </MgpPage>
  );
}
