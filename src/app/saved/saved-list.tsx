"use client";

import { useSaved, SaveButton } from "@/components/snm/saved";
import { Icon } from "@/components/snm/icon";

export function SavedList() {
  const items = useSaved();
  if (!items.length) {
    return (
      <div className="sn-emptystate">
        <h2>Nothing saved yet</h2>
        <p>Use the bookmark on any club, team, camp or trainer to keep it here.</p>
        <a className="sn-btn" href="/clubs">Find clubs</a>
      </div>
    );
  }
  return (
    <div className="sn-results">
      {items.map((it) => (
        <article key={it.href} className="sn-rowcard">
          <a href={it.href}>
            <div className={`sn-visual ${it.image ? "sn-logo" : "sn-empty"}`}>
              {it.image ? <img src={it.image} alt="" loading="lazy" /> : <span className="sn-monogram"><Icon name="shield" size={34} strokeWidth={1.5} /></span>}
            </div>
            <div className="sn-cardbody">
              {it.kind && <span className="sn-tag">{it.kind}</span>}
              <h3>{it.name}</h3>
              {it.place && <p className="sn-where"><Icon name="map-pin" size={16} />{it.place}</p>}
            </div>
          </a>
          <SaveButton item={it} />
        </article>
      ))}
    </div>
  );
}
