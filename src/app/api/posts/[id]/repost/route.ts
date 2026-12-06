import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { createPost, getPostById, toggleRepost } from "@/lib/modules/posts";

const bodySchema = z.object({
  quoteText: z.string().optional(),
  reposted: z.boolean().optional(),
});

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

  const body = bodySchema.parse(await req.json().catch(() => ({})));

  if (body.quoteText && body.quoteText.trim()) {
    const post = await createPost({
      authorId: session.user.id,
      text: body.quoteText,
      quoteOfId: id,
    });
    return NextResponse.json({ post }, { status: 201 });
  }

  try {
    const result = await toggleRepost(session.user.id, id, body.reposted);
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
