import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getArticle } from "@/lib/modules/articles";
import { ArticleReader } from "@/components/articles/article-reader";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const session = await getSession();
  const article = await getArticle(id, session?.user?.id ?? null);
  return { title: article?.title ?? "Article" };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const article = await getArticle(id, session?.user?.id ?? null);
  if (!article) notFound();

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator flex items-center gap-3 text-[14px]">
        <Link href="/articles" className="text-accent hover:underline">
          Articles
        </Link>
        <span className="text-fg-muted">/</span>
        <span className="text-fg-secondary truncate">{article.title}</span>
      </div>
      <ArticleReader article={article} />
    </div>
  );
}
