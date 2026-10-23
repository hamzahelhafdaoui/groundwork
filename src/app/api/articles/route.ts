import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import {
  listPublishedArticles,
  publishArticle,
  saveArticleDraft,
} from "@/lib/modules/articles";

const saveSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1).max(200),
  contentJson: z.unknown(),
  contentHtml: z.string(),
  excerpt: z.string().optional(),
  coverImageUrl: z.string().nullable().optional(),
  audience: z.string().optional(),
  language: z.string().optional(),
  publish: z.boolean().optional(),
});

export async function GET() {
  const session = await getSession();
  const items = await listPublishedArticles({
    viewerId: session?.user?.id ?? null,
  });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = saveSchema.parse(await req.json());
  try {
    let article = await saveArticleDraft({
      authorId: session.user.id,
      id: body.id,
      title: body.title,
      contentJson: body.contentJson,
      contentHtml: body.contentHtml,
      excerpt: body.excerpt,
      coverImageUrl: body.coverImageUrl,
      audience: body.audience,
      language: body.language,
    });
    if (body.publish && article) {
      article = await publishArticle(article.id, session.user.id);
    }
    return NextResponse.json({ article }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
