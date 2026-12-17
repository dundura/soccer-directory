import { QuickPostForm } from "@/components/mgp/quick-post-form";
import { quickPostFormMeta } from "@/lib/mgp-page-meta";

export const metadata = quickPostFormMeta("snm");

export default async function NewQuickPostPage({ searchParams }: { searchParams: Promise<{ admin?: string }> }) {
  const { admin } = await searchParams;
  return <QuickPostForm adminQuickAdd={admin === "1"} />;
}
