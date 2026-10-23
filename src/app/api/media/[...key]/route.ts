import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { postMedia, posts, user } from "@/lib/db/schema";
import { canViewAuthorContent } from "@/lib/auth/permissions";
import { readLocalFile } from "@/lib/media/storage";

/**
 * Media access is authorization-checked — protected posts' attachments
 * must remain inaccessible via direct URL to unauthorized users.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ key: string[] }> },
) {
  const session = await getSession();
  const { key: parts } = await ctx.params;
  const key = parts.map(decodeURIComponent).join("/");

  // Find post media referencing this key
  const media = await db.query.postMedia.findFirst({
    where: eq(postMedia.storageKey, key),
  });

  if (media) {
    const post = await db.query.posts.findFirst({
      where: and(eq(posts.id, media.postId), isNull(posts.deletedAt)),
    });
    if (!post) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    const author = await db.query.user.findFirst({
      where: eq(user.id, post.authorId),
    });
    const allowed = await canViewAuthorContent({
      viewerId: session?.user?.id ?? null,
      authorId: post.authorId,
      audience: post.audience,
      authorVisibility: author?.visibility,
    });
    if (!allowed) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  }

  // PDF / video keys under derivatives/uploads/videos — public ready assets
  // Campaign review docs are NOT served here
  if (key.startsWith("campaign_review/")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  try {
    const buf = await readLocalFile(key);
    const mime = key.endsWith(".png")
      ? "image/png"
      : key.endsWith(".webp")
        ? "image/webp"
        : key.endsWith(".gif")
          ? "image/gif"
          : key.endsWith(".pdf")
            ? "application/pdf"
            : key.endsWith(".mp4")
              ? "video/mp4"
              : "application/octet-stream";

    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": media
          ? "private, max-age=60"
          : "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
}
