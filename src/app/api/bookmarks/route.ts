import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import { bookmarks } from "@/lib/db/schema";
import { getPostById } from "@/lib/modules/posts";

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

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = z
    .object({
      postId: z.string().optional(),
      articleId: z.string().optional(),
      videoId: z.string().optional(),
      pdfId: z.string().optional(),
      campaignId: z.string().optional(),
    })
    .parse(await req.json());

  const id = newId("bm");
  await db.insert(bookmarks).values({
    id,
    userId: session.user.id,
    ...body,
  });
  return NextResponse.json({ id }, { status: 201 });
}
