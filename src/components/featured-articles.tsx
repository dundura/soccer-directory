import { getFamilyArticles } from "@/components/snm/club-profile";
import { MGP_DISPLAY_FONT } from "@/components/mgp/mgp-ui";
import "./featured-articles.css";

/** Featured articles on every listing page: the same three articles, magazine covers and skewed
 *  heading as the club and team pages (Neil 2027-01-01: "same magazine for all"). */
export async function FeaturedArticles() {
  const articles = await getFamilyArticles();
  if (articles.length === 0) return null;
  return (
    <section className={`fa ${MGP_DISPLAY_FONT}`} aria-label="Featured articles">
      <div className="fa-head">
        <h2>Featured articles</h2>
        <a href="/blog">All articles &rarr;</a>
      </div>
      <div className="fa-grid">
        {articles.map((a) => (
          <a key={a.slug} className="fa-card" href={`/blog/${a.slug}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {a.thumb && <img src={a.thumb} alt="" loading="lazy" />}
            <div>
              {a.category && <small>{a.category}</small>}
              <h3>{a.title}</h3>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
