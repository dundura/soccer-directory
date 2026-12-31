"use client";

import { useState } from "react";
import "./announcement-section.css";

export function AnnouncementSection({
  listingName,
  heading,
  text,
  image,
  ctaUrl,
  ctaLabel,
}: {
  listingName?: string;
  heading?: string;
  text?: string;
  image?: string;
  ctaUrl?: string;
  ctaLabel?: string;
}) {
  const title = (heading || "Special Announcement").trim();
  const [lightboxOpen, setLightboxOpen] = useState(false);

  return (
    <>
      <section className="an-card">
        {image && (
          <button type="button" onClick={() => setLightboxOpen(true)} className="an-img" aria-label="Open the picture">
            <img src={image} alt={listingName ? `${listingName} announcement${heading ? `: ${heading}` : ""}` : heading || "Announcement"} />
          </button>
        )}
        <div className="an-body">
          <h2 className="an-h">{title}{/[.!?]$/.test(title) ? "" : <span className="an-dot">.</span>}</h2>
          {text && <p className="an-text">{text}</p>}
          {ctaUrl && <a href={ctaUrl} target="_blank" rel="noopener noreferrer" className="an-btn">{ctaLabel || "Learn More →"}</a>}
        </div>
      </section>

      {/* Lightbox modal */}
      {lightboxOpen && image && (
        <div
          className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-2xl transition-colors"
            aria-label="Close"
          >
            &#x2715;
          </button>
          <img
            src={image}
            alt={listingName ? `${listingName} announcement${heading ? `: ${heading}` : ""}` : heading || "Announcement"}
            className="max-w-full max-h-[90vh] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
