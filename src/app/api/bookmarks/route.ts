import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import { bookmarks } from "@/lib/db/schema";
import { getPostById, toggleBookmark } from "@/lib/modules/posts";

export async function GET() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const rows = await db
    .select()
    .from(bookmarks)
    .where(eq(bookmarks.userId, session.user.id))
    .orderBy(desc(bookmarks.createdAt))
    .limit(100);

  const items = [];
  for (const b of rows) {
    if (b.postId) {
      const post = await getPostById(b.postId, session.user.id);
      if (post) items.push({ ...b, post });
    } else {
      items.push(b);
    }
  }
  return NextResponse.json({ items });
}

const postSchema = z.object({
  postId: z.string().optional(),
  articleId: z.string().optional(),
  videoId: z.string().optional(),
  pdfId: z.string().optional(),
  campaignId: z.string().optional(),
  bookmarked: z.boolean().optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = postSchema.parse(await req.json());

  if (body.postId) {
    try {
      const result = await toggleBookmark(
        session.user.id,
        body.postId,
        body.bookmarked,
      );
      return NextResponse.json(result);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "error";
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }

  // Non-post bookmarks remain insert-or-noop for articles/videos/etc.
  const existing = await db.query.bookmarks.findFirst({
    where: and(
      eq(bookmarks.userId, session.user.id),
      body.articleId
        ? eq(bookmarks.articleId, body.articleId)
        : body.videoId
          ? eq(bookmarks.videoId, body.videoId)
          : body.pdfId
            ? eq(bookmarks.pdfId, body.pdfId)
            : body.campaignId
              ? eq(bookmarks.campaignId, body.campaignId)
              : eq(bookmarks.userId, session.user.id),
    ),
  });
  if (existing) {
    return NextResponse.json({ id: existing.id, bookmarked: true });
  }

  const id = newId("bm");
  await db.insert(bookmarks).values({
    id,
    userId: session.user.id,
    articleId: body.articleId,
    videoId: body.videoId,
    pdfId: body.pdfId,
    campaignId: body.campaignId,
  });
  return NextResponse.json({ id, bookmarked: true }, { status: 201 });
}
