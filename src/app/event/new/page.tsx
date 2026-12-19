"use client";

import { Suspense, useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { ImageUpload } from "@/components/image-upload";
import { EVENT_TYPES, EVENT_DIRECTORY, isEventType } from "@/lib/event-types";

const DIRECTORY_LABELS: Record<string, string> = {
  tryouts: "Tryouts", camps: "Camps", tournaments: "Tournaments", scrimmages: "Scrimmages", futsal: "Futsal", "special-events": "Special events",
};

const TYPE_PATHS: Record<string, string> = {
  club: "clubs", team: "teams", trainer: "trainers", camp: "camps", tournament: "tournaments",
  futsal: "futsal", podcast: "podcasts", service: "services", tryout: "tryouts",
  specialevent: "special-events", guest: "guest-play", fbgroup: "facebook-groups",
  youtube: "youtube-channels", trainingapp: "training-apps", blog: "blogs",
  recruiter: "college-recruiting", instagrampage: "instagram-pages", tiktokpage: "tiktok-pages",
  soccerbook: "books-and-authors", photovideo: "photo-video-services", player: "players",
  scrimmage: "scrimmages", marketplace: "shop", ebook: "ebooks", giveaway: "giveaways",
};

export default function NewEventPage() {
  return <Suspense><NewEventForm /></Suspense>;
}

const field = "w-full px-4 py-3 rounded-xl border border-border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-accent/30";

function NewEventForm() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const listingType = searchParams.get("type") || "";
  const listingId = searchParams.get("id") || "";
  const listingSlug = searchParams.get("slug") || "";
  // Clubs and teams create typed events; the type decides which directory page lists it.
  const typed = listingType === "club" || listingType === "team";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [previewImage, setPreviewImage] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [eventType, setEventType] = useState("");
  const [endDate, setEndDate] = useState("");
  const [ages, setAges] = useState("");
  const [gender, setGender] = useState("");
  const [price, setPrice] = useState("");
  const [registerUrl, setRegisterUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  if (status === "loading") {
    return <div className="max-w-[800px] mx-auto px-6 py-16 text-center"><div className="animate-pulse text-muted">Loading...</div></div>;
  }

  if (!session?.user?.id || !listingType || !listingId) {
    return <div className="max-w-[800px] mx-auto px-6 py-16 text-center"><p className="text-muted">Invalid link. Please go back to your listing.</p></div>;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    if (typed && !eventType) { setError("Choose an event type."); return; }
    if (typed) {
      const missing = [
        [description.trim(), "a description"], [eventDate, "a start date"], [ages.trim(), "ages"],
        [gender, "gender"], [price.trim(), "a price (or Free)"], [location.trim(), "a location"],
      ].filter(([v]) => !v).map(([, n]) => n);
      if (missing.length) { setError(`Please add ${missing.join(", ")}.`); return; }
    }
    if (endDate && eventDate && endDate < eventDate) { setError("The end date can't be before the start date."); return; }
    if (endDate && !eventDate) { setError("Add a start date before the end date."); return; }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/listing-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create", listingType, listingId, title, description, previewImage,
          eventDate, eventTime, address, location, website, contactEmail,
          ...(typed ? { eventType, endDate, ages, gender, price, registerUrl, requireType: true } : {}),
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || "Something went wrong. Please try again.");
      }
      const pathPrefix = TYPE_PATHS[listingType] || listingType;
      router.push(`/${pathPrefix}/${listingSlug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
    setSubmitting(false);
  }

  return (
    <div className="max-w-[800px] mx-auto px-6 py-10">
      <div className="mb-8">
        <a href={`/${TYPE_PATHS[listingType] || listingType}/${listingSlug}`} className="text-sm text-muted hover:text-primary transition-colors">&larr; Back to listing</a>
        <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold text-primary uppercase tracking-tight mt-3">{typed ? "Add event" : "Create Special Event"}</h1>
        {typed && <p className="text-sm text-muted mt-2">The event shows on your profile, on its own page and on the matching directory page until its last day has passed.</p>}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-white rounded-2xl p-6 md:p-8 border border-border">
        {typed && (
          <div>
            <label htmlFor="ev-type" className="block text-sm font-semibold text-primary mb-2">Event type *</label>
            <select id="ev-type" value={eventType} onChange={(e) => setEventType(e.target.value)} required className={field}>
              <option value="">Choose a type</option>
              {EVENT_TYPES.map((t) => <option key={t} value={t}>{t === "Showcase" ? "College showcase" : t}</option>)}
            </select>
            {isEventType(eventType) && <p className="text-xs text-muted mt-1.5">Also listed on {eventType === "Showcase" ? "College Showcases" : DIRECTORY_LABELS[EVENT_DIRECTORY[eventType]]}.</p>}
          </div>
        )}
        <div>
          <label className="block text-sm font-semibold text-primary mb-2">Event Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={typed ? "e.g. Open Tryout" : "e.g. Summer Showcase 2026"} className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30" required />
        </div>

        <div>
          <label className="block text-sm font-semibold text-primary mb-2">Description{typed && " *"}</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell people about this event..." rows={4} className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none" />
        </div>

        <div className={`grid gap-4 ${typed ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2"}`}>
          <div>
            <label className="block text-sm font-semibold text-primary mb-2">{typed ? "Start date *" : "Date"}</label>
            <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30" />
          </div>
          {typed && (
            <div>
              <label className="block text-sm font-semibold text-primary mb-2">End date <span className="font-normal text-muted">(optional, last day)</span></label>
              <input type="date" value={endDate} min={eventDate || undefined} onChange={(e) => setEndDate(e.target.value)} className={field} />
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-primary mb-2">Time</label>
            <input type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30" />
          </div>
        </div>

        {typed && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-primary mb-2">Ages *</label>
              <input type="text" value={ages} onChange={(e) => setAges(e.target.value)} placeholder="e.g. U10–U12 or 2014–2016" maxLength={120} className={field} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-primary mb-2">Gender *</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)} className={field}>
                <option value="">Choose…</option>
                <option>Boys</option>
                <option>Girls</option>
                <option>Boys &amp; Girls</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-primary mb-2">Price *</label>
              <input type="text" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. Free or $40" maxLength={120} className={field} />
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-primary mb-2">Location / Venue{typed && " *"}</label>
          <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Charlotte Soccer Complex" className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30" />
        </div>

        <div>
          <label className="block text-sm font-semibold text-primary mb-2">Address</label>
          <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full address (optional)" className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30" />
        </div>

        <div>
          {typed && (
            <div className="mb-5">
              <label className="block text-sm font-semibold text-primary mb-2">Registration link</label>
              <input type="url" value={registerUrl} onChange={(e) => setRegisterUrl(e.target.value)} placeholder="https://..." className={field} />
              <p className="text-xs text-muted mt-1.5">Shows a Register button next to Contact.</p>
            </div>
          )}
          <label className="block text-sm font-semibold text-primary mb-2">{typed ? "Event website" : "Website / Registration URL"}</label>
          <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30" />
        </div>

        <div>
          <label className="block text-sm font-semibold text-primary mb-2">Contact Email</label>
          <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="email@example.com" className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30" />
        </div>

        <div>
          <label className="block text-sm font-semibold text-primary mb-2">{typed ? "Flyer or event photo" : "Preview Image (shown when sharing)"}</label>
          {typed && <p className="text-xs text-muted -mt-1 mb-2">Optional. Upload your event flyer; parents can open it full size.</p>}
          {previewImage ? (
            <div className="relative inline-block">
              <img src={previewImage} alt="Preview" className="max-h-[200px] rounded-xl object-cover" />
              <button type="button" onClick={() => setPreviewImage("")} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white text-sm flex items-center justify-center hover:bg-black/80">&#x2715;</button>
            </div>
          ) : (
            <ImageUpload onUploaded={(url) => setPreviewImage(url)} />
          )}
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={submitting || !title.trim()} className="px-8 py-3 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover transition-colors disabled:opacity-50">
            {submitting ? "Creating..." : typed ? "Add event" : "Create Special Event"}
          </button>
          <a href={`/${TYPE_PATHS[listingType] || listingType}/${listingSlug}`} className="px-8 py-3 rounded-xl border border-border font-medium hover:bg-surface transition-colors text-sm flex items-center">
            Cancel
          </a>
        </div>
      </form>
    </div>
  );
}
