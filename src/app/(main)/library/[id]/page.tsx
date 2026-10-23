import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getPdf, listPdfDiscussions } from "@/lib/modules/pdfs";
import { PdfReader } from "@/components/library/pdf-reader";
import { PdfDiscussion } from "@/components/library/pdf-discussion";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const session = await getSession();
  const doc = await getPdf(id, session?.user?.id ?? null);
  return { title: doc?.title ?? "Document" };
}

export default async function PdfPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const doc = await getPdf(id, session?.user?.id ?? null);
  if (!doc) notFound();
  const discussions = await listPdfDiscussions(id);

  return (
    <div className="px-4 py-4">
      <Link href="/library" className="text-[14px] text-accent hover:underline">
        ← PDF Library
      </Link>
      <h1 className="text-[22px] font-bold mt-3">{doc.title}</h1>
      <p className="text-[14px] text-fg-secondary mt-1">
        Author: {doc.authorName} · uploaded by @
        {doc.uploader?.handle ?? "unknown"} · {doc.language}
        {doc.isScanned ? " · scanned document" : ""}
      </p>
      <p className="text-[12px] text-fg-muted mt-2">{doc.encryptionLabel}</p>
      {doc.processingState !== "ready" && (
        <p className="mt-3 text-[14px] text-warning">
          Processing state: {doc.processingState}
          {doc.processingError ? ` — ${doc.processingError}` : ""}
        </p>
      )}
      {doc.description && (
        <p className="mt-3 text-[15px] whitespace-pre-wrap">{doc.description}</p>
      )}
      {doc.rightsInfo && (
        <p className="mt-2 text-[13px] text-fg-muted">Rights: {doc.rightsInfo}</p>
      )}

      {doc.processingState === "ready" && doc.readingCopyKey && (
        <PdfReader
          src={`/api/media/${encodeURIComponent(doc.readingCopyKey)}`}
          title={doc.title}
          isScanned={doc.isScanned}
          pageCount={doc.pageCount}
        />
      )}

      <PdfDiscussion
        pdfId={doc.id}
        initial={discussions.map((d) => ({
          id: d.id,
          text: d.text,
          pageReference: d.pageReference,
          createdAt: d.createdAt.toISOString(),
          authorId: d.authorId,
        }))}
        signedIn={Boolean(session?.user)}
      />
    </div>
  );
}
