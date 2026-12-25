import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getBlogs, getBlogPosts, getMemberArticles } from "@/lib/db";
import { MGP_BLOG_CATEGORY } from "@/lib/mgp-blog";
import { BlogFilters } from "./filters";
import type { Metadata } from "next";

export const revalidate = 3600;

export const metadata = pageMeta("/blogs", "Soccer Blogs | MyGuestPlayers", "Discover soccer blogs covering youth development, coaching, player development, college recruiting, and more.");

export default async function BlogsPage() {
  const [blogs, blogPosts, memberArticles] = await Promise.all([getBlogs(), getBlogPosts(), getMemberArticles()]);
  const recentPosts = blogPosts.filter((p) => p.category !== MGP_BLOG_CATEGORY).slice(0, 6).map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    category: p.category,
    date: p.date,
    readTime: p.readTime,
    coverImage: p.coverImage,
    type: "blog" as const,
  }));
  const userPosts = memberArticles.slice(0, 10).map((p) => ({
    id: p.id,
    slug: p.slug || p.id,
    title: p.title || "",
    excerpt: p.body?.replace(/<[^>]*>/g, "").slice(0, 150) || "",
    category: "",
    date: new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    readTime: "",
    coverImage: p.ogImageUrl || p.imageUrl || undefined,
    type: "post" as const,
  }));
  return <Suspense><BlogFilters blogs={blogs} blogPosts={recentPosts} userPosts={userPosts} /></Suspense>;
}
