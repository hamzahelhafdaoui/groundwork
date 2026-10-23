import { Queue, Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pdfDocuments, videos } from "@/lib/db/schema";
import {
  putObject,
  readLocalFile,
  sha256Buffer,
} from "@/lib/media/storage";
import { markVideoReady } from "@/lib/modules/videos";

const redisUrl = process.env.REDIS_URL ?? "redis://127.0.0.1:6379";

let connection: IORedis | null = null;

function getConnection() {
  if (!connection) {
    connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  }
  return connection;
}

export const pdfQueue = new Queue("pdf-process", {
  connection: getConnection(),
});
export const videoQueue = new Queue("video-process", {
  connection: getConnection(),
});
export const notifyQueue = new Queue("notifications", {
  connection: getConnection(),
});

export async function enqueuePdfProcess(pdfId: string) {
  await pdfQueue.add(
    "process",
    { pdfId },
    { attempts: 3, backoff: { type: "exponential", delay: 2000 } },
  );
}

export async function enqueueVideoProcess(videoId: string) {
  await videoQueue.add(
    "process",
    { videoId },
    { attempts: 3, backoff: { type: "exponential", delay: 2000 } },
  );
}

async function processPdf(job: Job<{ pdfId: string }>) {
  const { pdfId } = job.data;
  await db
    .update(pdfDocuments)
    .set({ processingState: "scanning", updatedAt: new Date() })
    .where(eq(pdfDocuments.id, pdfId));

  const doc = await db.query.pdfDocuments.findFirst({
    where: eq(pdfDocuments.id, pdfId),
  });
  if (!doc) return;

  // Local scan stub: verify magic bytes + checksum; do NOT send to public third parties
  const buf = await readLocalFile(doc.originalKey);
  if (buf.toString("ascii", 0, 5) !== "%PDF-") {
    await db
      .update(pdfDocuments)
      .set({
        processingState: "rejected",
        processingError: "invalid_pdf_magic",
        updatedAt: new Date(),
      })
      .where(eq(pdfDocuments.id, pdfId));
    return;
  }

  const sha = sha256Buffer(buf);
  if (sha !== doc.sha256) {
    await db
      .update(pdfDocuments)
      .set({
        processingState: "rejected",
        processingError: "checksum_mismatch",
        updatedAt: new Date(),
      })
      .where(eq(pdfDocuments.id, pdfId));
    return;
  }

  await db
    .update(pdfDocuments)
    .set({ processingState: "processing", updatedAt: new Date() })
    .where(eq(pdfDocuments.id, pdfId));

  // Produce a reading copy (identical bytes in local/dev; production may sanitize)
  const readingKey = `derivatives/${pdfId}/reading.pdf`;
  await putObject(readingKey, buf, "application/pdf");

  // Naive page count / text extract markers
  const pageApprox = Math.max(1, (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length);
  const hasText = /\/Font|BT\s/.test(buf.toString("latin1", 0, Math.min(buf.length, 200_000)));

  await db
    .update(pdfDocuments)
    .set({
      readingCopyKey: readingKey,
      pageCount: pageApprox,
      isScanned: !hasText,
      extractableText: hasText
        ? null
        : null,
      processingState: "ready",
      processingError: null,
      updatedAt: new Date(),
    })
    .where(eq(pdfDocuments.id, pdfId));
}

async function processVideo(job: Job<{ videoId: string }>) {
  const { videoId } = job.data;
  const v = await db.query.videos.findFirst({
    where: eq(videos.id, videoId),
  });
  if (!v || !v.originalKey) {
    await db
      .update(videos)
      .set({
        processingState: "failed",
        processingError: "missing_original",
      })
      .where(eq(videos.id, videoId));
    return;
  }

  // Dev worker: mark ready with a single "original" rendition.
  // Production should run ffmpeg in an isolated worker for adaptive renditions.
  await markVideoReady(videoId, [
    {
      quality: "original",
      url: `/api/media/${encodeURIComponent(v.originalKey)}`,
      width: 1280,
      height: 720,
    },
  ]);
}

export function startWorkers() {
  const concurrency = Number(process.env.WORKER_CONCURRENCY ?? 2);
  const pdfWorker = new Worker("pdf-process", processPdf, {
    connection: getConnection(),
    concurrency,
  });
  const videoWorker = new Worker("video-process", processVideo, {
    connection: getConnection(),
    concurrency,
  });

  pdfWorker.on("failed", (job, err) => {
    console.error("[pdf-worker] failed", job?.id, err.message);
  });
  videoWorker.on("failed", (job, err) => {
    console.error("[video-worker] failed", job?.id, err.message);
  });

  console.log("[workers] pdf + video processors started");
  return { pdfWorker, videoWorker };
}
