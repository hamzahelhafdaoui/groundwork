import Link from "next/link";
import { listPdfs } from "@/lib/modules/pdfs";
import { getSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "PDF Library" };

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ language?: string; subject?: string }>;
}) {
  const sp = await searchParams;
  const session = await getSession();
  const items = await listPdfs({
    language: sp.language,
    subject: sp.subject,
    limit: 40,
  });

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold">PDF Library</h1>
          <p className="text-[14px] text-fg-secondary mt-1">
            Searchable reading library with discussion threads. Visitors can
            browse public resources without an account.
          </p>
        </div>
        {session?.user && (
          <Link
            href="/library/upload"
            className="shrink-0 h-10 inline-flex items-center rounded-full bg-accent px-4 text-[14px] font-semibold text-white"
          >
            Submit
          </Link>
        )}
      </div>
      <p className="px-4 py-2 text-[12px] text-fg-muted border-b border-separator">
        Public library documents are readable by the service — not end-to-end
        encrypted. Private files belong in encrypted DMs.
      </p>
      <div className="px-4 py-3 flex flex-wrap gap-2 text-[13px]">
        {["en", "ar", "es", "fr"].map((lang) => (
          <Link
            key={lang}
            href={`/library?language=${lang}`}
            className="h-9 inline-flex items-center rounded-full border border-separator px-3 hover:bg-bg-hover"
          >
            {lang}
          </Link>
        ))}
      </div>
      {items.length === 0 && (
        <p className="px-4 py-10 text-center text-fg-muted">
          No ready documents yet.
        </p>
      )}
      <ul>
        {items.map((d) => (
          <li key={d.id} className="border-b border-separator">
            <Link
              href={`/library/${d.id}`}
              className="block px-4 py-4 hover:bg-bg-hover"
            >
              <h2 className="text-[16px] font-semibold">{d.title}</h2>
              <p className="text-[13px] text-fg-muted mt-1">
                Author: {d.authorName} · uploaded resource · {d.language}
                {d.publicationYear ? ` · ${d.publicationYear}` : ""}
                {d.pageCount ? ` · ${d.pageCount} pages` : ""}
                {d.isScanned ? " · scanned (limited full-text search)" : ""}
              </p>
              {d.description && (
                <p className="text-[14px] text-fg-secondary mt-1 line-clamp-2">
                  {d.description}
                </p>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
