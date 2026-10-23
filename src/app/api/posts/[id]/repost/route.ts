import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { createPost, getPostById } from "@/lib/modules/posts";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const original = await getPostById(id, session.user.id);
  if (!original) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    quoteText?: string;
  };

  if (body.quoteText && body.quoteText.trim()) {
    const post = await createPost({
      authorId: session.user.id,
      text: body.quoteText,
      quoteOfId: id,
    });
    return NextResponse.json({ post }, { status: 201 });
  }

  const post = await createPost({
    authorId: session.user.id,
    text: "",
    isRepost: true,
    repostOfId: id,
  });
  return NextResponse.json({ post }, { status: 201 });
}
