import { pageMeta } from "@/lib/og";
import { FAQPage } from "./faq-client";
import type { Metadata } from "next";

export const metadata = pageMeta("/faq", "FAQ | Anytime Soccer Training Help Center | Soccer Near Me", "Find answers to common questions about Anytime Soccer Training — getting started, team setup, homework, account management, and training tips.");

export default function Page() {
  return <FAQPage />;
}
