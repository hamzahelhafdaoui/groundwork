import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import {
  pdfDiscussions,
  pdfDocuments,
  user,
} from "@/lib/db/schema";
import {
  assertAllowedPdf,
  putObject,
  sha256Buffer,
} from "@/lib/media/storage";

/**
 * Public PDF library pipeline (OWASP-aligned):
 * 1. Validate magic bytes (not filename / Content-Type alone)
 * 2. Enforce size limits
 * 3. Quarantine
 * 4. Scan + process in isolated worker
 * 5. Serve reading derivatives from isolated origin without session cookies
 *
 * Private encrypted DM attachments must NEVER enter this pipeline.
 */

export async function submitPdf(input: {
  uploaderId: string;
  title: string;
  authorName?: string;
  description?: string;
  language?: string;
  subjects?: string[];
  publicationYear?: number | null;
  edition?: string;
  sourceInfo?: string;
  rightsInfo?: string;
  data: Buffer;
  claimedMime: string;
}) {
  const max = Number(process.env.PDF_MAX_BYTES ?? 26_214_400);
  if (input.data.length > max) throw new Error("PDF_TOO_LARGE");
  assertAllowedPdf(input.data);

  const sha = sha256Buffer(input.data);

  // Exact duplicate within public scope
  const dup = await db.query.pdfDocuments.findFirst({
    where: and(
      eq(pdfDocuments.sha256, sha),
      eq(pdfDocuments.audience, "public"),
      isNull(pdfDocuments.deletedAt),
    ),
  });
  if (dup && dup.processingState === "ready") {
    return { duplicateOf: dup.id, document: await getPdf(dup.id, input.uploaderId) };
  }

  const id = newId("pdf");
  const key = `quarantine/${id}.pdf`;
  await putObject(key, input.data, "application/pdf");

  await db.insert(pdfDocuments).values({
    id,
    uploaderId: input.uploaderId,
    title: input.title,
    authorName: input.authorName?.trim() || "unknown",
    description: input.description ?? "",
    language: input.language ?? "en",
    subjects: input.subjects ?? [],
    publicationYear: input.publicationYear ?? null,
    edition: input.edition,
    sourceInfo: input.sourceInfo,
    rightsInfo: input.rightsInfo,
    originalKey: key,
    sha256: sha,
    byteSize: input.data.length,
    processingState: "quarantine",
    audience: "public",
  });

  try {
    const { enqueuePdfProcess } = await import("@/workers/queues");
    await enqueuePdfProcess(id);
  } catch {
    await db
      .update(pdfDocuments)
      .set({ processingError: "queued_or_pending_worker" })
      .where(eq(pdfDocuments.id, id));
  }

  return { document: await getPdf(id, input.uploaderId) };
}

export async function getPdf(id: string, viewerId: string | null) {
  const doc = await db.query.pdfDocuments.findFirst({
    where: and(eq(pdfDocuments.id, id), isNull(pdfDocuments.deletedAt)),
  });
  if (!doc) return null;
  if (doc.audience !== "public" && doc.uploaderId !== viewerId) return null;

  // Only ready (or uploader viewing own) for full access
  if (
    doc.processingState !== "ready" &&
    doc.uploaderId !== viewerId &&
    doc.moderationState !== "ok"
  ) {
    return null;
  }

  const uploader = await db.query.user.findFirst({
    where: eq(user.id, doc.uploaderId),
  });

  return {
    ...doc,
    uploader: uploader
      ? {
          id: uploader.id,
          handle: uploader.handle,
          name: uploader.name,
          image: uploader.image,
        }
      : null,
    encryptionLabel:
      "Public library documents are readable by the service. They are not end-to-end encrypted. Private files belong in encrypted DMs.",
  };
}

export async function listPdfs(opts: {
  language?: string;
  subject?: string;
  limit?: number;
}) {
  const rows = await db
    .select()
    .from(pdfDocuments)
    .where(
      and(
        eq(pdfDocuments.audience, "public"),
        eq(pdfDocuments.processingState, "ready"),
        eq(pdfDocuments.moderationState, "ok"),
        isNull(pdfDocuments.deletedAt),
        opts.language ? eq(pdfDocuments.language, opts.language) : sql`true`,
      ),
    )
    .orderBy(desc(pdfDocuments.createdAt))
    .limit(opts.limit ?? 30);

  // Do not rank exclusively by download count
  return rows;
}

export async function addPdfDiscussion(input: {
  pdfId: string;
  authorId: string;
  text: string;
  pageReference?: number | null;
  parentId?: string | null;
}) {
  const doc = await getPdf(input.pdfId, input.authorId);
  if (!doc || doc.processingState !== "ready") throw new Error("NOT_FOUND");
  const id = newId("pdcm");
  await db.insert(pdfDiscussions).values({
    id,
    pdfId: input.pdfId,
    authorId: input.authorId,
    text: input.text.trim().slice(0, 4000),
    pageReference: input.pageReference ?? null,
    parentId: input.parentId ?? null,
  });
  return id;
}

export async function listPdfDiscussions(pdfId: string) {
  return db
    .select()
    .from(pdfDiscussions)
    .where(
      and(eq(pdfDiscussions.pdfId, pdfId), isNull(pdfDiscussions.deletedAt)),
    )
    .orderBy(desc(pdfDiscussions.createdAt));
}
