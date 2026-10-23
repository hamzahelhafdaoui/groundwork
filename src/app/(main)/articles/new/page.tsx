import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { ArticleEditor } from "@/components/articles/article-editor";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "New article" };

export default async function NewArticlePage() {
  const session = await getSession();
  if (!session?.user) redirect("/login?next=/articles/new");
  return <ArticleEditor />;
}
