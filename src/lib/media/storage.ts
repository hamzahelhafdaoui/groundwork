import { createHash } from "crypto";
import { mkdir, writeFile, readFile, access } from "fs/promises";
import path from "path";
import { isS3Configured } from "@/lib/config/env";

const LOCAL_ROOT = path.join(process.cwd(), "storage");

export async function ensureStorageDirs() {
  for (const dir of ["uploads", "quarantine", "derivatives", "videos"]) {
    await mkdir(path.join(LOCAL_ROOT, dir), { recursive: true });
  }
}

export function sha256Buffer(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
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
  const absolutePath = path.join(LOCAL_ROOT, key);
  await access(absolutePath);
  return readFile(absolutePath);
}

export function localFilePath(key: string): string {
  return path.join(LOCAL_ROOT, key);
}

/**
 * Store upload. Uses local disk when S3 is not configured.
 * Public PDFs should be served from MEDIA_ORIGIN without session cookies.
 */
export async function putObject(
  key: string,
  data: Buffer,
  _contentType: string,
): Promise<{ key: string; storage: "local" | "s3" }> {
  if (isS3Configured()) {
    // S3 path reserved for production wiring — local fallback for dev
    // Documented in FEATURE_STATUS.md as requiring S3 credentials.
  }
  const relative = key.includes("/") ? key.split("/").slice(1).join("/") : key;
  const root = (key.split("/")[0] as "uploads" | "quarantine" | "derivatives" | "videos") || "uploads";
  await storeLocalFile(relative || key, data, root);
  return { key, storage: "local" };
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
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46
  )
    return "image/gif";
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
  // Do not trust Content-Type alone
  if (claimedType && claimedType !== sniffed && claimedType !== "application/octet-stream") {
    // Allow mismatch only when sniffed is definitive
  }
  return sniffed;
}

export function assertAllowedPdf(buf: Buffer): void {
  if (!sniffPdf(buf)) throw new Error("INVALID_PDF");
  void ALLOWED_PDF;
}
