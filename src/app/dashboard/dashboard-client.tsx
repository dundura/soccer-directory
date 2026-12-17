"use client";

import { useState, useEffect } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { ListingForm } from "@/components/listing-form";
import { MyGuestPlayPanel } from "@/components/mgp/my-guest-play-panel";
import { useIsMgpHost } from "@/components/mgp/mgp-host";
import type { ListingType } from "@/lib/types";

const TYPE_PATHS: Record<string, string> = {
  club: "clubs",
  team: "teams",
  trainer: "trainers",
  camp: "camps",
  guest: "guest-play",
  tournament: "tournaments",
  futsal: "futsal",
  marketplace: "shop",
  equipment: "shop",
  gear: "gear",
  soccerbook: "books-and-authors",
  showcase: "camps",
  player: "players",
  podcast: "podcasts",
  fbgroup: "facebook-groups",
  instagrampage: "instagram-pages",
  tiktokpage: "tiktok-pages",
  service: "services",
  photovideo: "photo-video-services",
  tryout: "tryouts",
  specialevent: "special-events",
  recruiter: "college-recruiting",
  trainingapp: "training-apps",
  ebook: "ebooks",
  giveaway: "giveaways",
  blog: "blogs",
  youtube: "youtube-channels",
  fundraiser: "fundraiser",
  scrimmage: "scrimmages",
  consultant: "consultants",
  trip: "international-trips",
};

const TYPE_LABELS: Record<string, string> = {
  club: "Club",
  team: "Team",
  trainer: "Trainer",
  camp: "Camp",
  guest: "Guest Play",
  tournament: "Tournament",
  futsal: "Futsal",
  marketplace: "Equipment",
  equipment: "Equipment",
  gear: "Gear",
  soccerbook: "Book & Author",
  showcase: "College Showcase",
  player: "Player Profile",
  podcast: "Podcast",
  fbgroup: "Facebook Group",
  instagrampage: "Instagram Page",
  tiktokpage: "TikTok Page",
  service: "Other Product / Service",
  photovideo: "Photo & Video Service",
  tryout: "Tryout",
  specialevent: "Special Event",
  recruiter: "College Recruiting Advisor",
  trainingapp: "Training App",
  ebook: "Ebook",
  giveaway: "Free Giveaway",
  blog: "Blog",
  youtube: "YouTube Channel",
  fundraiser: "Fundraiser",
  scrimmage: "Scrimmage",
  consultant: "Performance Consultant",
};

type Listing = { id: string; slug: string; name: string; status: string; type: string };


// After sign-in or sign-up, go back to where they came from (Neil 2026-12-17: people signing up from
// "Post a listing" landed on My account and never posted). Only same-site paths are followed.
function goToNext() {
  if (typeof window === "undefined") return;
  const next = new URLSearchParams(window.location.search).get("next") || "";
  if (next.startsWith("/") && !next.startsWith("//")) window.location.href = next;
}

function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) {
      setError("Invalid email or password");
    } else goToNext();
    setLoading(false);
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);

      // Auto-login after signup
      await signIn("credentials", { email, password, redirect: false });
      goToNext();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    }
    setLoading(false);
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error);
      }
      setResetSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
    setLoading(false);
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="bg-white rounded-2xl border border-border p-8 md:p-10 text-center mb-8">
        <div className="text-5xl mb-4">{mode === "forgot" ? "📧" : mode === "login" ? "👋" : "🚀"}</div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold mb-3">
          {mode === "forgot" ? "Reset your password" : mode === "login" ? "Sign in to your account" : "Create your free account"}
        </h2>
        <p className="text-muted mb-6">
          {mode === "forgot"
            ? "Enter your email and we'll send you a reset link"
            : mode === "login"
            ? "Manage your listings on Soccer Near Me"
            : "Start listing your club, team, camp, or training services"}
        </p>

        {mode === "forgot" && resetSent ? (
          <div className="mb-6">
            <p className="text-sm text-green-600 font-medium mb-4">If an account exists with that email, a reset link has been sent. Check your inbox.</p>
            <button onClick={() => { setMode("login"); setResetSent(false); setError(""); }} className="text-accent-hover font-semibold hover:underline text-sm">
              Back to Sign In
            </button>
          </div>
        ) : (
        <form onSubmit={mode === "forgot" ? handleForgot : mode === "login" ? handleLogin : handleSignup} className="space-y-3 mb-6 text-left">
          {mode === "signup" && (
            <input
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
            />
          )}
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
          {mode !== "forgot" && (
          <input
            type="password"
            placeholder={mode === "signup" ? "Password (min. 6 characters)" : "Password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === "signup" ? 6 : undefined}
            className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
          )}

          {error && <p className="text-accent text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary-light transition-colors disabled:opacity-50"
          >
            {loading ? "Please wait..." : mode === "forgot" ? "Send Reset Link" : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
        )}

        <p className="text-sm text-muted">
          {mode === "login" ? (
            <>
              <button onClick={() => { setMode("forgot"); setError(""); }} className="text-accent-hover font-semibold hover:underline">
                Forgot password?
              </button>
              <span className="mx-2">&middot;</span>
              Don&apos;t have an account?{" "}
              <button onClick={() => { setMode("signup"); setError(""); }} className="text-accent-hover font-semibold hover:underline">
                Sign up free
              </button>
            </>
          ) : mode === "forgot" && !resetSent ? (
            <>
              Remember your password?{" "}
              <button onClick={() => { setMode("login"); setError(""); }} className="text-accent-hover font-semibold hover:underline">
                Sign in
              </button>
            </>
          ) : mode === "signup" ? (
            <>
              Already have an account?{" "}
              <button onClick={() => { setMode("login"); setError(""); }} className="text-accent-hover font-semibold hover:underline">
                Sign in
              </button>
            </>
          ) : null}
        </p>
      </div>

      {/* What you can do */}
      <div className="bg-surface rounded-2xl p-6 md:p-8">
        <h3 className="font-[family-name:var(--font-display)] font-bold mb-4">With a free account you can:</h3>
        <div className="space-y-3 text-sm text-muted">
          {[
            "Create listings for your club, teams, camps, or training services",
            "Edit your information anytime — changes go live instantly",
            "Post guest player opportunities for tournaments",
            "Get discovered by thousands of soccer families",
            "Access Anytime Soccer Training team plans at a special rate",
          ].map((text) => (
            <div key={text} className="flex items-start gap-3">
              <span className="text-accent text-lg mt-0.5">✓</span>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AccountSettings() {
  const { data: session, update } = useSession();
  const [name, setName] = useState(session?.user?.name || "");
  const [email, setEmail] = useState(session?.user?.email || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      await update({ name, email });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    }
    setSaving(false);
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch("/api/user/profile", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete account");
      signOut({ callbackUrl: "/" });
    } catch {
      setError("Failed to delete account");
      setDeleting(false);
    }
  }

  return (
    <div className="mt-12 pt-8 border-t border-border">
      <h3 className="font-[family-name:var(--font-display)] text-xl font-bold mb-6">Account Settings</h3>
      <div className="bg-white rounded-2xl border border-border p-6 md:p-8">
        <form onSubmit={handleSave} className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium mb-1">Screen Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
            />
          </div>
          {error && <p className="text-[#DC373E] text-sm">{error}</p>}
          {saved && <p className="text-green-600 text-sm">Profile updated successfully!</p>}
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-primary text-white font-semibold hover:bg-primary-light transition-colors text-sm disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>

        <hr className="border-border my-6" />

        <div>
          <h4 className="text-sm font-bold text-[#DC373E] mb-2">Danger Zone</h4>
          <p className="text-muted text-sm mb-3">Permanently delete your account and all your listings. This cannot be undone.</p>
          {!deleteConfirm ? (
            <button
              onClick={() => setDeleteConfirm(true)}
              className="px-6 py-2.5 rounded-xl border-2 border-red-200 text-[#DC373E] font-semibold text-sm hover:bg-red-50 transition-colors"
            >
              Delete Account
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-6 py-2.5 rounded-xl bg-[#DC373E] text-white font-semibold text-sm hover:bg-[#C42F36] transition-colors disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Yes, delete my account"}
              </button>
              <button
                onClick={() => setDeleteConfirm(false)}
                className="px-6 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-surface transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DashboardContent() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type") as ListingType | null;
  const editTypeParam = searchParams.get("editType") as ListingType | null;
  const editIdParam = searchParams.get("editId");
  const seriesBookParam = searchParams.get("seriesBook");
  const [listings, setListings] = useState<Listing[]>([]);
  // Two pills: Guest Player (guest play listings, guest player profiles, quick posts) and Soccer Near Me (everything else).
  // myguestplayers.com opens on Guest Player (Neil 2026-12-17: the full dashboard was too much for guest players).
  const isMgp = useIsMgpHost();
  const [tab, setTab] = useState<"guest" | "snm">(isMgp ? "guest" : "snm");
  const isGuestType = (t: string) => t === "guest" || t === "player";
  const shown = listings.filter((l) => (tab === "guest") === isGuestType(String(l.type)));
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(!!typeParam);
  const [formDefaultType, setFormDefaultType] = useState<ListingType | undefined>(typeParam || undefined);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [archiving, setArchiving] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<string | null>(null);

  // Edit state
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [editData, setEditData] = useState<Record<string, string> | null>(null);
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    fetchListings();
  }, []);

  // Auto-open edit form when editType and editId params are present
  useEffect(() => {
    if (editTypeParam && editIdParam && !editingListing && !loading && session?.user?.id) {
      handleEdit({ id: editIdParam, slug: "", type: editTypeParam, name: "", status: "approved" });
    }
  }, [editTypeParam, editIdParam, loading, session]);

  async function fetchListings() {
    setLoading(true);
    try {
      const res = await fetch("/api/listings");
      if (res.ok) {
        const data = await res.json();
        setListings(data);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }

  async function handleEdit(listing: Listing) {
    setEditLoading(true);
    try {
      const res = await fetch(`/api/listings?type=${listing.type}&id=${listing.id}`);
      if (res.ok) {
        const data = await res.json();
        setEditData(data);
        setEditingListing({ ...listing, slug: data.slug || listing.slug, name: data.name || listing.name });
      }
    } catch { /* ignore */ }
    setEditLoading(false);
  }

  async function handleArchive(listing: Listing) {
    if (!confirm(`Archive "${listing.name}"? This will hide it from public view.`)) return;
    setArchiving(listing.id);
    try {
      const res = await fetch("/api/listings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: listing.type, id: listing.id }),
      });
      if (res.ok) {
        setListings((prev) => prev.map((l) => l.id === listing.id ? { ...l, status: "archived" } : l));
      }
    } catch { /* ignore */ }
    setArchiving(null);
  }

  async function handleRestore(listing: Listing) {
    if (!confirm(`Restore "${listing.name}"? It will be visible to the public again.`)) return;
    setRestoring(listing.id);
    try {
      const res = await fetch("/api/listings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: listing.type, id: listing.id, action: "restore" }),
      });
      if (res.ok) {
        setListings((prev) => prev.map((l) => l.id === listing.id ? { ...l, status: "approved" } : l));
      }
    } catch { /* ignore */ }
    setRestoring(null);
  }

  async function handleDelete(listing: Listing) {
    if (!confirm(`Permanently delete "${listing.name}"? This cannot be undone.`)) return;
    setDeleting(listing.id);
    try {
      const res = await fetch("/api/listings", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: listing.type, id: listing.id }),
      });
      if (res.ok) {
        setListings((prev) => prev.filter((l) => l.id !== listing.id));
      }
    } catch { /* ignore */ }
    setDeleting(null);
  }

  // Edit form
  if (editingListing && editData) {
    return (
      <div className="max-w-2xl mx-auto">
        <a
          href={`/${TYPE_PATHS[editingListing.type] || editingListing.type}/${editingListing.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-hover hover:text-accent transition-colors mb-4"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to Listing
        </a>
        <div className="bg-white rounded-2xl border border-border p-6 md:p-8">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold mb-6">
            Edit {TYPE_LABELS[editingListing.type] || editingListing.type}: {editingListing.name}
          </h2>
          <ListingForm
            mode="edit"
            editType={editingListing.type as ListingType}
            editId={editingListing.id}
            initialData={editData}
            onSuccess={(newSlug?: string, newType?: string) => {
              if (newSlug && newType) {
                const path = `/${TYPE_PATHS[newType] || newType}/${newSlug}`;
                setEditingListing(null); setEditData(null);
                router.push(path);
              } else {
                const path = `/${TYPE_PATHS[editingListing.type] || editingListing.type}/${editingListing.slug}`;
                setEditingListing(null); setEditData(null);
                router.push(path);
              }
            }}
            onCancel={() => { setEditingListing(null); setEditData(null); }}
          />
        </div>
      </div>
    );
  }

  // Create form
  if (showForm) {
    return (
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => { setShowForm(false); setFormDefaultType(undefined); }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-hover hover:text-accent transition-colors mb-4"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to My Listings
        </button>
        <div className="bg-white rounded-2xl border border-border p-6 md:p-8">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold mb-6">
            {formDefaultType === "player" ? "Create Guest Player Listing" : formDefaultType === "guest" ? "Create Team Event Listing" : formDefaultType === "soccerbook" && seriesBookParam ? "Create New Book" : "Create New Listing"}
          </h2>
          <ListingForm
            defaultType={formDefaultType}
            seriesBookId={formDefaultType === "soccerbook" ? seriesBookParam || undefined : undefined}
            onSuccess={(newSlug?: string, newType?: string) => {
              if (newSlug && newType) {
                // A new guest play listing opens with the "Your listing is live" share panel.
                const path = `/${TYPE_PATHS[newType] || newType}/${newSlug}${newType === "guest" ? "?published=1" : ""}`;
                setShowForm(false); setFormDefaultType(undefined);
                router.push(path);
              } else {
                setShowForm(false); setFormDefaultType(undefined); fetchListings();
              }
            }}
            onCancel={() => { setShowForm(false); setFormDefaultType(undefined); }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Welcome + Actions */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
            Welcome, {session?.user?.name || "User"}
          </h2>
          <p className="text-muted mt-1">Manage your listings below</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="px-6 py-2.5 rounded-xl border border-border font-semibold text-muted hover:bg-surface transition-colors text-sm"
        >
          Sign Out
        </button>
      </div>

      {/* The pills are a MyGuestPlayers thing; soccer-near-me.com shows only its own listings (Neil 2026-12-17). */}
      {isMgp && <div className="flex gap-2 mb-4 flex-wrap">
        <button type="button" onClick={() => setTab("guest")} className={`px-5 py-2 rounded-full text-sm font-semibold border transition-colors ${tab === "guest" ? "bg-primary text-white border-primary" : "bg-white text-primary border-border hover:bg-surface"}`}>Guest Player</button>
        <button type="button" onClick={() => setTab("snm")} className={`px-5 py-2 rounded-full text-sm font-semibold border transition-colors ${tab === "snm" ? "bg-primary text-white border-primary" : "bg-white text-primary border-border hover:bg-surface"}`}>Soccer Near Me</button>
      </div>}
      <div className="flex gap-3 flex-wrap mb-8">
        {tab === "guest" ? (
          <>
            {/* Guest listings use the simple MyGuestPlayers form, not the Soccer Near Me listing form (Neil 2026-12-17). */}
            <a href="/guest-play/posts/new?kind=team" className="px-6 py-2.5 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover transition-colors text-sm">+ Team Event Listing</a>
            <a href="/guest-play/posts/new?kind=player" className="px-6 py-2.5 rounded-xl bg-primary text-white font-semibold hover:bg-primary-light transition-colors text-sm">+ Guest Player Listing</a>
          </>
        ) : (
          <button onClick={() => { setFormDefaultType(undefined); setShowForm(true); }} className="px-6 py-2.5 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover transition-colors text-sm">+ New Listing</button>
        )}
      </div>

      {/* Guest play listings and posts: Mark filled (renders nothing when there are none) */}
      {tab === "guest" && <MyGuestPlayPanel />}

      {/* Listings */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-border p-12 text-center">
          <p className="text-muted">Loading your listings...</p>
        </div>
      ) : shown.length === 0 ? (
        tab === "guest" ? (
          <div className="bg-white rounded-2xl border border-border p-8 text-center">
            <h3 className="font-[family-name:var(--font-display)] text-xl font-bold mb-5">What would you like to post?</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-left">
              <a href="/guest-play/posts/new?kind=team" className="block rounded-xl border-2 border-accent p-5 hover:bg-surface transition-colors">
                <div className="font-bold text-accent text-lg mb-1">+ Team Event Listing</div>
                <div className="text-sm text-muted">Your team needs guest players for a tournament, showcase or trip.</div>
              </a>
              <a href="/guest-play/posts/new?kind=player" className="block rounded-xl border-2 border-primary p-5 hover:bg-surface transition-colors">
                <div className="font-bold text-primary text-lg mb-1">+ Guest Player Listing</div>
                <div className="text-sm text-muted">Your player wants to guest for a team.</div>
              </a>
            </div>
          </div>
        ) : (
        <div className="bg-white rounded-2xl border border-border p-12 text-center">
          <div className="text-5xl mb-4">📋</div>
          <h3 className="font-[family-name:var(--font-display)] text-xl font-bold mb-2">No listings yet</h3>
          <p className="text-muted mb-6">Create your first listing to get discovered by soccer families in your area.</p>
          <div className="flex gap-3 justify-center flex-wrap">
            <button
              onClick={() => { setFormDefaultType(undefined); setShowForm(true); }}
              className="px-8 py-3 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover transition-colors"
            >
              Create Your First Listing
            </button>
          </div>
        </div>
        )
      ) : (
        <div className="space-y-4">
          {shown.map((listing) => (
            <div
              key={listing.id}
              className="bg-white rounded-2xl border border-border p-6 flex items-center justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold bg-surface text-primary px-2 py-0.5 rounded-full">
                    {TYPE_LABELS[listing.type] || listing.type}
                  </span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    listing.status === "approved"
                      ? "bg-green-50 text-green-700"
                      : listing.status === "pending"
                      ? "bg-yellow-50 text-yellow-700"
                      : listing.status === "archived"
                      ? "bg-gray-100 text-gray-600"
                      : "bg-red-50 text-red-700"
                  }`}>
                    {listing.status}
                  </span>
                </div>
                <h3 className="font-[family-name:var(--font-display)] font-bold text-lg truncate">{listing.name}</h3>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-4">
                {listing.status !== "archived" ? (
                  <>
                    {listing.type === "player" && (
                      <a
                        href={`/dashboard/player?id=${listing.id}`}
                        className="px-4 py-2 rounded-xl bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                      >
                        Dashboard
                      </a>
                    )}
                    <a
                      href={`/posts/new-blog?type=${listing.type}&id=${listing.id}&slug=${listing.slug}&name=${encodeURIComponent(listing.name)}`}
                      className="px-4 py-2 rounded-xl bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                    >
                      Write Blog Post
                    </a>
                    <button
                      onClick={() => handleEdit(listing)}
                      disabled={editLoading}
                      className="px-4 py-2 rounded-xl bg-accent/10 text-accent-hover text-sm font-medium hover:bg-accent/20 transition-colors disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <a
                      href={`/${TYPE_PATHS[listing.type] || listing.type}/${listing.slug}`}
                      className="px-4 py-2 rounded-xl border border-border text-sm font-medium hover:bg-surface transition-colors"
                    >
                      View
                    </a>
                    <button
                      onClick={() => handleArchive(listing)}
                      disabled={archiving === listing.id}
                      className="px-4 py-2 rounded-xl border border-amber-200 text-sm font-medium text-amber-600 hover:bg-amber-50 transition-colors disabled:opacity-50"
                    >
                      {archiving === listing.id ? "..." : "Archive"}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleRestore(listing)}
                      disabled={restoring === listing.id}
                      className="px-4 py-2 rounded-xl border border-green-200 text-sm font-medium text-green-600 hover:bg-green-50 transition-colors disabled:opacity-50"
                    >
                      {restoring === listing.id ? "..." : "Restore"}
                    </button>
                    <button
                      onClick={() => handleDelete(listing)}
                      disabled={deleting === listing.id}
                      className="px-4 py-2 rounded-xl border border-red-200 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                    >
                      {deleting === listing.id ? "..." : "Delete"}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <AccountSettings />
    </div>
  );
}

export default function DashboardClient() {
  const { status, data: session } = useSession();

  if (status === "loading") {
    return (
      <>
        <div className="bg-primary text-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-bold mb-3">Dashboard</h1>
            <p className="text-white/70 text-lg">Loading...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="bg-primary text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-bold mb-3">
            {status === "authenticated" ? `Welcome, ${session?.user?.name || "User"}` : "Dashboard"}
          </h1>
          <p className="text-white/70 text-lg">
            {status === "authenticated" ? "Create and manage your listings" : "Sign in to manage your listings"}
          </p>
        </div>
      </div>
      <div className="bg-white min-h-[60vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {status === "authenticated" ? <DashboardContent /> : <AuthForm />}
        </div>
      </div>
    </>
  );
}
