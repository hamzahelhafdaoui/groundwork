import { createHash } from "crypto";
import { mkdir, writeFile, readFile, access } from "fs/promises";
import path from "path";
import { put, head, get } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { isS3Configured } from "@/lib/config/env";
import { db } from "@/lib/db/client";
import { mediaObjects } from "@/lib/db/schema";

const LOCAL_ROOT = path.join(process.cwd(), "storage");

export async function ensureStorageDirs() {
  for (const dir of ["uploads", "quarantine", "derivatives", "videos"]) {
    await mkdir(path.join(LOCAL_ROOT, dir), { recursive: true });
  }
}

export function sha256Buffer(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function storeLocalFile(
  relativeKey: string,
  data: Buffer,
  root: "uploads" | "quarantine" | "derivatives" | "videos" = "uploads",
): Promise<{ key: string; absolutePath: string }> {
  await ensureStorageDirs();
  const key = `${root}/${relativeKey}`;
  const absolutePath = path.join(LOCAL_ROOT, key);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, data);
  return { key, absolutePath };
}

export async function readLocalFile(key: string): Promise<Buffer> {
  const indexed = await db.query.mediaObjects.findFirst({
    where: eq(mediaObjects.key, key),
  });
  if (indexed?.url && blobConfigured()) {
    const accessMode = (indexed.access === "private" ? "private" : "public") as
      | "private"
      | "public";
    const result = await get(indexed.url, {
      access: accessMode,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    if (!result?.stream) throw new Error("BLOB_NOT_FOUND");
    const reader = result.stream.getReader();
    const chunks: Uint8Array[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    return Buffer.concat(chunks.map((c) => Buffer.from(c)));
  }

  const absolutePath = path.join(LOCAL_ROOT, key);
  await access(absolutePath);
  return readFile(absolutePath);
}

export function localFilePath(key: string): string {
  return path.join(LOCAL_ROOT, key);
}

export async function getPublicMediaUrl(key: string): Promise<string | null> {
  const indexed = await db.query.mediaObjects.findFirst({
    where: eq(mediaObjects.key, key),
  });
  if (indexed?.access === "public" && indexed.url) return indexed.url;
  return null;
}

/**
 * Prefer Vercel Blob when BLOB_READ_WRITE_TOKEN is set (durable on Vercel).
 * Fall back to local disk for development.
 */
export async function putObject(
  key: string,
  data: Buffer,
  contentType: string,
  opts?: { access?: "public" | "private" },
): Promise<{ key: string; storage: "local" | "s3" | "blob"; url?: string }> {
  const accessMode = opts?.access ?? "public";

  if (blobConfigured()) {
    const blob = await put(key, data, {
      access: accessMode,
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });

    await db
      .insert(mediaObjects)
      .values({
        key,
        url: blob.url,
        mimeType: contentType,
        byteSize: data.length,
        access: accessMode,
        storage: "blob",
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: mediaObjects.key,
        set: {
          url: blob.url,
          mimeType: contentType,
          byteSize: data.length,
          access: accessMode,
          storage: "blob",
          updatedAt: new Date(),
        },
      });

    return { key, storage: "blob", url: blob.url };
  }

  if (isS3Configured()) {
    // Reserved for S3-compatible wiring
  }

  const relative = key.includes("/") ? key.split("/").slice(1).join("/") : key;
  const root =
    (key.split("/")[0] as
      | "uploads"
      | "quarantine"
      | "derivatives"
      | "videos") || "uploads";
  await storeLocalFile(relative || key, data, root);
  return { key, storage: "local" };
}

export async function objectExists(key: string): Promise<boolean> {
  try {
    if (blobConfigured()) {
      const indexed = await db.query.mediaObjects.findFirst({
        where: eq(mediaObjects.key, key),
      });
      if (indexed?.url) {
        try {
          await head(indexed.url, { token: process.env.BLOB_READ_WRITE_TOKEN });
          return true;
        } catch {
          return false;
        }
      }
    }
    await access(path.join(LOCAL_ROOT, key));
    return true;
  } catch {
    return false;
  }
}

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_PDF = "application/pdf";

export function sniffImageMime(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  )
    return "image/png";
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return "image/gif";
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return null;
}

export function sniffPdf(buf: Buffer): boolean {
  return buf.length >= 5 && buf.toString("ascii", 0, 5) === "%PDF-";
}

export function assertAllowedImage(buf: Buffer, claimedType: string): string {
  const sniffed = sniffImageMime(buf);
  if (!sniffed || !ALLOWED_IMAGE_TYPES.has(sniffed)) {
    throw new Error("INVALID_IMAGE_TYPE");
  }
  void claimedType;
  return sniffed;
}

export function assertAllowedPdf(buf: Buffer): void {
  if (!sniffPdf(buf)) throw new Error("INVALID_PDF");
  void ALLOWED_PDF;
}
