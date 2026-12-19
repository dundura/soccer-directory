// Products from soccer organizations on the older directory pages (books, ebooks, shop) that do not
// use DirectoryView yet. Renders nothing when there are none.
import { GridCard } from "../cards";
import type { DirItem } from "../directory-view";

export function OrgOffersStrip({ items, title = "From soccer organizations" }: { items: DirItem[]; title?: string }) {
  if (!items.length) return null;
  return (
    <section className="sn-page" aria-labelledby="org-offers-h">
      <div className="sn-wrap py-10">
        <h2 id="org-offers-h" className="text-2xl font-extrabold text-primary mb-5">{title}</h2>
        <div className="sn-cards">{items.map((l) => <GridCard key={l.id} l={l} />)}</div>
      </div>
    </section>
  );
}
