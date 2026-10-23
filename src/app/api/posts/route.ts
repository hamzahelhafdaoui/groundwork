import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { createPost, createThread, getPostById } from "@/lib/modules/posts";

const createSchema = z.object({
  text: z.string().default(""),
  audience: z.string().default("public"),
  contentWarning: z.string().nullable().optional(),
  replyToId: z.string().nullable().optional(),
  quoteOfId: z.string().nullable().optional(),
  articleId: z.string().nullable().optional(),
  videoId: z.string().nullable().optional(),
  campaignId: z.string().nullable().optional(),
  pdfId: z.string().nullable().optional(),
  media: z
    .array(
      z.object({
        storageKey: z.string(),
        mimeType: z.string(),
        byteSize: z.number(),
        altText: z.string().optional(),
        width: z.number().optional(),
        height: z.number().optional(),
      }),
    )
    .max(4)
    .optional(),
  thread: z
    .array(z.object({ text: z.string(), contentWarning: z.string().optional() }))
    .optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = createSchema.parse(await req.json());

  try {
    if (body.thread && body.thread.length > 1) {
      const posts = await createThread(
        session.user.id,
        body.thread,
        body.audience,
      );
      return NextResponse.json({ posts }, { status: 201 });
    }

    const post = await createPost({
      authorId: session.user.id,
      text: body.text,
      audience: body.audience,
      contentWarning: body.contentWarning,
      replyToId: body.replyToId,
      quoteOfId: body.quoteOfId,
      articleId: body.articleId,
      videoId: body.videoId,
      campaignId: body.campaignId,
      pdfId: body.pdfId,
      media: body.media,
    });
    return NextResponse.json({ post }, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const session = await getSession();
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id_required" }, { status: 400 });
  const post = await getPostById(id, session?.user?.id ?? null);
  if (!post) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ post });
}
