import { notFound } from "next/navigation";
import { QuickPostForm } from "@/components/mgp/quick-post-form";
import { getQuickPost } from "@/lib/mgp-quick-posts";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit Quick Post", robots: { index: false, follow: false } };

export default async function EditQuickPostPage({ params }: { params: Promise<{ id: string }> }) {
  const post = await getQuickPost((await params).id);
  if (!post) notFound();
  return <QuickPostForm edit={post} />;
}
