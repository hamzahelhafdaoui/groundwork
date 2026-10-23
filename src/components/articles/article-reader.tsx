"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type Article = {
  id: string;
  title: string;
  contentHtml: string;
  excerpt?: string | null;
  publishedAt?: Date | string | null;
  revision: number;
  updatedAt: Date | string;
  author: { handle: string; name: string };
};

export function ArticleReader({ article }: { article: Article }) {
  const [scale, setScale] = useState(1);

  const toc = useMemo(() => {
    const headings: { id: string; text: string; level: number }[] = [];
    const re = /<h([123])[^>]*>(.*?)<\/h\1>/gi;
    let m;
    let i = 0;
    while ((m = re.exec(article.contentHtml))) {
      const text = m[2]!.replace(/<[^>]+>/g, "");
      const id = `h-${i++}`;
      headings.push({ id, text, level: Number(m[1]) });
    }
    return headings;
  }, [article.contentHtml]);

  const htmlWithIds = useMemo(() => {
    let i = 0;
    return article.contentHtml.replace(
      /<h([123])([^>]*)>/gi,
      (_full, level, attrs) => {
        const id = `h-${i++}`;
        return `<h${level}${attrs} id="${id}">`;
      },
    );
  }, [article.contentHtml]);

  async function shareToFeed() {
    await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `Read: ${article.title}`,
        articleId: article.id,
      }),
    });
  }

  async function bookmark() {
    await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId: article.id }),
    });
  }

  const published = article.publishedAt
    ? new Date(article.publishedAt).toLocaleString()
    : null;

  return (
    <div className="px-4 py-6">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setScale((s) => Math.max(0.85, s - 0.1))}
          aria-label="Decrease text size"
        >
          A−
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setScale((s) => Math.min(1.4, s + 0.1))}
          aria-label="Increase text size"
        >
          A+
        </Button>
        <Button size="sm" variant="secondary" onClick={bookmark}>
          Bookmark
        </Button>
        <Button size="sm" onClick={shareToFeed}>
          Share to feed
        </Button>
      </div>

      <h1 className="text-[28px] font-bold leading-tight tracking-tight">
        {article.title}
      </h1>
      <p className="mt-2 text-[14px] text-fg-secondary">
        <Link
          href={`/u/${article.author.handle}`}
          className="hover:underline font-medium text-fg"
        >
          {article.author.name}
        </Link>
        {published ? ` · Published ${published}` : ""}
        {article.revision > 1
          ? ` · Revised ${new Date(article.updatedAt).toLocaleString()} (rev ${article.revision})`
          : ""}
      </p>

      {toc.length > 1 && (
        <nav
          className="mt-6 rounded-xl border border-separator p-3"
          aria-label="Table of contents"
        >
          <p className="text-[13px] font-semibold mb-2">Contents</p>
          <ul className="space-y-1">
            {toc.map((h) => (
              <li
                key={h.id}
                style={{ paddingInlineStart: (h.level - 1) * 12 }}
              >
                <a
                  href={`#${h.id}`}
                  className="text-[14px] text-accent hover:underline"
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div
        className="article-prose mt-6"
        style={{ fontSize: `${1.125 * scale}rem` }}
        // Sanitized server-side before storage
        dangerouslySetInnerHTML={{ __html: htmlWithIds }}
      />
    </div>
  );
}
