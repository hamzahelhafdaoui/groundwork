import Link from "next/link";
import { listPublishedArticles } from "@/lib/modules/articles";
import { getSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Articles" };

export default async function ArticlesPage() {
  const session = await getSession();
  const items = await listPublishedArticles({
    viewerId: session?.user?.id ?? null,
  });

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold">Articles</h1>
          <p className="text-[14px] text-fg-secondary mt-1">
            Essays, analysis, journalism, and guides — no paywalls or paid
            ranking privileges.
          </p>
        </div>
        {session?.user && (
          <Link
            href="/articles/new"
            className="shrink-0 h-10 inline-flex items-center rounded-full bg-accent px-4 text-[14px] font-semibold text-white"
          >
            Write
          </Link>
        )}
      </div>
      {items.length === 0 && (
        <p className="px-4 py-10 text-center text-fg-muted text-[15px]">
          No published articles yet.
        </p>
      )}
      <ul>
        {items.map((a) => (
          <li key={a.id} className="border-b border-separator">
            <Link
              href={`/articles/${a.id}`}
              className="block px-4 py-4 hover:bg-bg-hover"
            >
              <h2 className="text-[17px] font-semibold leading-snug">
                {a.title}
              </h2>
              {a.excerpt && (
                <p className="text-[14px] text-fg-secondary mt-1 line-clamp-2">
                  {a.excerpt}
                </p>
              )}
              <p className="text-[13px] text-fg-muted mt-2">
                {a.author.name} · @{a.author.handle}
                {a.publishedAt
                  ? ` · ${new Date(a.publishedAt).toLocaleDateString()}`
                  : ""}
                {a.revision > 1 ? ` · rev ${a.revision}` : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
