import type { Metadata } from "next";
import { ogMeta } from "@/lib/og";

// The contact form pages are thin forms: kept out of the index (links still followed), with their
// own title and og:url instead of the homepage defaults.
export async function generateMetadata({ params }: { params: Promise<{ type: string; slug: string }> }): Promise<Metadata> {
  const { type, slug } = await params;
  return {
    ...ogMeta("Send a Message | Soccer Near Me", "Send a message through Soccer Near Me. Your note goes straight to the listing owner.", null, `/contact/${type}/${slug}`),
    robots: { index: false, follow: true },
  };
}

export default function ContactFormLayout({ children }: { children: React.ReactNode }) {
  return children;
}
