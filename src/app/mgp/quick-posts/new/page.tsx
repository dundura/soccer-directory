// One workflow: a new post is a listing (Neil 2026-12-17).
import { redirect } from "next/navigation";

export default function NewQuickPostPage() {
  redirect("/guest-play/posts/new");
}
