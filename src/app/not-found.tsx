import type { Metadata } from "next";

// Custom 404. Next's built-in one adds its own <title> on top of the layout's, which gave 404 pages
// two title tags (Ahrefs: "Multiple title tags"). Neutral wording: it also serves myguestplayers.com.
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold text-primary">Page not found</h1>
      <p className="mt-3 text-muted">This page has moved or no longer exists.</p>
      <a href="/" className="mt-6 inline-block font-semibold text-accent hover:underline">Go to the home page</a>
    </div>
  );
}
