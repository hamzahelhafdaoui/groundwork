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

const redisUrl = process.env.REDIS_URL ?? "";

let connection: IORedis | null = null;
let pdfQueue: Queue | null = null;
let videoQueue: Queue | null = null;
let notifyQueue: Queue | null = null;

function getConnection(): IORedis | null {
  if (!redisUrl) return null;
  if (!connection) {
    connection = new IORedis(redisUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      enableOfflineQueue: false,
    });
  }
  return connection;
}

function getPdfQueue(): Queue | null {
  const conn = getConnection();
  if (!conn) return null;
  if (!pdfQueue) pdfQueue = new Queue("pdf-process", { connection: conn });
  return pdfQueue;
}

function getVideoQueue(): Queue | null {
  const conn = getConnection();
  if (!conn) return null;
  if (!videoQueue) videoQueue = new Queue("video-process", { connection: conn });
  return videoQueue;
}

export function getNotifyQueue(): Queue | null {
  const conn = getConnection();
  if (!conn) return null;
  if (!notifyQueue) notifyQueue = new Queue("notifications", { connection: conn });
  return notifyQueue;
}

/** Inline PDF processing when Redis/workers are unavailable (e.g. Vercel-only). */
async function processPdfInline(pdfId: string) {
  await db
    .update(pdfDocuments)
    .set({ processingState: "scanning", updatedAt: new Date() })
    .where(eq(pdfDocuments.id, pdfId));

  const doc = await db.query.pdfDocuments.findFirst({
    where: eq(pdfDocuments.id, pdfId),
  });
  if (!doc) return;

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

  const readingKey = `derivatives/${pdfId}/reading.pdf`;
  await putObject(readingKey, buf, "application/pdf");
  const pageApprox = Math.max(
    1,
    (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length,
  );
  const hasText = /\/Font|BT\s/.test(
    buf.toString("latin1", 0, Math.min(buf.length, 200_000)),
  );

  await db
    .update(pdfDocuments)
    .set({
      readingCopyKey: readingKey,
      pageCount: pageApprox,
      isScanned: !hasText,
      processingState: "ready",
      processingError: null,
      updatedAt: new Date(),
    })
    .where(eq(pdfDocuments.id, pdfId));
}

export async function enqueuePdfProcess(pdfId: string) {
  const q = getPdfQueue();
  if (!q) {
    await processPdfInline(pdfId);
    return;
  }
  try {
    await q.add(
      "process",
      { pdfId },
      { attempts: 3, backoff: { type: "exponential", delay: 2000 } },
    );
  } catch {
    await processPdfInline(pdfId);
  }
}

export async function enqueueVideoProcess(videoId: string) {
  const q = getVideoQueue();
  if (!q) {
    const v = await db.query.videos.findFirst({
      where: eq(videos.id, videoId),
    });
    if (v?.originalKey) {
      await markVideoReady(videoId, [
        {
          quality: "original",
          url: `/api/media/${encodeURIComponent(v.originalKey)}`,
          width: 1280,
          height: 720,
        },
      ]);
    }
    return;
  }
  try {
    await q.add(
      "process",
      { videoId },
      { attempts: 3, backoff: { type: "exponential", delay: 2000 } },
    );
  } catch {
    const v = await db.query.videos.findFirst({
      where: eq(videos.id, videoId),
    });
    if (v?.originalKey) {
      await markVideoReady(videoId, [
        {
          quality: "original",
          url: `/api/media/${encodeURIComponent(v.originalKey)}`,
          width: 1280,
          height: 720,
        },
      ]);
    }
  }
}

async function processPdf(job: Job<{ pdfId: string }>) {
  await processPdfInline(job.data.pdfId);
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
  const conn = getConnection();
  if (!conn) {
    console.log("[workers] Redis not configured — skipping BullMQ workers");
    return { pdfWorker: null, videoWorker: null };
  }
  const concurrency = Number(process.env.WORKER_CONCURRENCY ?? 2);
  const pdfWorker = new Worker("pdf-process", processPdf, {
    connection: conn,
    concurrency,
  });
  const videoWorker = new Worker("video-process", processVideo, {
    connection: conn,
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
