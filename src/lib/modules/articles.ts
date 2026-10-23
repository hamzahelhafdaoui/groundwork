import { and, desc, eq, isNull } from "drizzle-orm";
import sanitizeHtml from "sanitize-html";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import {
  articleComments,
  articleRevisions,
  articles,
  user,
} from "@/lib/db/schema";
import { canViewAuthorContent } from "@/lib/auth/permissions";

const SANITIZE: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    "img",
    "h1",
    "h2",
    "h3",
    "h4",
    "blockquote",
    "pre",
    "code",
    "figure",
    "figcaption",
    "sup",
    "section",
  ],
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    img: ["src", "alt", "title", "width", "height"],
    a: ["href", "name", "target", "rel"],
    "*": ["id", "class"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  // Never allow executable HTML
  disallowedTagsMode: "discard",
};

export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, SANITIZE);
}

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "article"
  );
}

export async function saveArticleDraft(input: {
  authorId: string;
  id?: string;
  title: string;
  contentJson: unknown;
  contentHtml: string;
  excerpt?: string;
  coverImageUrl?: string | null;
  audience?: string;
  language?: string;
}) {
  const safeHtml = sanitizeArticleHtml(input.contentHtml);
  const now = new Date();

  if (input.id) {
    const existing = await db.query.articles.findFirst({
      where: eq(articles.id, input.id),
    });
    if (!existing || existing.authorId !== input.authorId) {
      throw new Error("NOT_FOUND");
    }
    if (existing.status === "published") {
      // Creating a revision on edit of published
      const nextRev = existing.revision + 1;
      await db.insert(articleRevisions).values({
        id: newId("arev"),
        articleId: existing.id,
        revision: existing.revision,
        title: existing.title,
        contentJson: existing.contentJson,
        contentHtml: existing.contentHtml,
        editorId: input.authorId,
      });
      await db
        .update(articles)
        .set({
          title: input.title,
          contentJson: input.contentJson,
          contentHtml: safeHtml,
          excerpt: input.excerpt ?? existing.excerpt,
          coverImageUrl: input.coverImageUrl ?? existing.coverImageUrl,
          audience: input.audience ?? existing.audience,
          language: input.language ?? existing.language,
          revision: nextRev,
          updatedAt: now,
        })
        .where(eq(articles.id, existing.id));
      return getArticle(existing.id, input.authorId);
    }

    await db
      .update(articles)
      .set({
        title: input.title,
        contentJson: input.contentJson,
        contentHtml: safeHtml,
        excerpt: input.excerpt ?? "",
        coverImageUrl: input.coverImageUrl ?? null,
        audience: input.audience ?? existing.audience,
        language: input.language ?? existing.language,
        updatedAt: now,
      })
      .where(eq(articles.id, existing.id));
    return getArticle(existing.id, input.authorId);
  }

  const id = newId("art");
  const slug = `${slugify(input.title)}-${id.slice(-6)}`;
  await db.insert(articles).values({
    id,
    authorId: input.authorId,
    title: input.title,
    slug,
    contentJson: input.contentJson,
    contentHtml: safeHtml,
    excerpt: input.excerpt ?? "",
    coverImageUrl: input.coverImageUrl ?? null,
    audience: input.audience ?? "public",
    status: "draft",
    language: input.language ?? "en",
  });
  return getArticle(id, input.authorId);
}

export async function publishArticle(articleId: string, authorId: string) {
  const existing = await db.query.articles.findFirst({
    where: eq(articles.id, articleId),
  });
  if (!existing || existing.authorId !== authorId) throw new Error("NOT_FOUND");

  await db
    .update(articles)
    .set({
      status: "published",
      publishedAt: existing.publishedAt ?? new Date(),
      updatedAt: new Date(),
    })
    .where(eq(articles.id, articleId));

  return getArticle(articleId, authorId);
}

export async function getArticle(id: string, viewerId: string | null) {
  const article = await db.query.articles.findFirst({
    where: and(eq(articles.id, id), isNull(articles.deletedAt)),
  });
  if (!article) return null;

  if (article.status !== "published" && article.authorId !== viewerId) {
    return null;
  }

  const author = await db.query.user.findFirst({
    where: eq(user.id, article.authorId),
  });
  if (!author) return null;

  const allowed = await canViewAuthorContent({
    viewerId,
    authorId: article.authorId,
    audience: article.audience,
    authorVisibility: author.visibility,
  });
  if (!allowed && article.authorId !== viewerId) return null;

  return {
    ...article,
    author: {
      id: author.id,
      handle: author.handle,
      name: author.name,
      image: author.image,
    },
  };
}

export async function listPublishedArticles(opts: {
  viewerId: string | null;
  limit?: number;
}) {
  const rows = await db
    .select()
    .from(articles)
    .where(
      and(
        eq(articles.status, "published"),
        eq(articles.audience, "public"),
        eq(articles.moderationState, "ok"),
        isNull(articles.deletedAt),
      ),
    )
    .orderBy(desc(articles.publishedAt))
    .limit(opts.limit ?? 20);

  const items = [];
  for (const a of rows) {
    const full = await getArticle(a.id, opts.viewerId);
    if (full) items.push(full);
  }
  return items;
}

export async function addArticleComment(input: {
  articleId: string;
  authorId: string;
  text: string;
  parentId?: string | null;
}) {
  const article = await getArticle(input.articleId, input.authorId);
  if (!article) throw new Error("NOT_FOUND");
  const id = newId("acmt");
  await db.insert(articleComments).values({
    id,
    articleId: input.articleId,
    authorId: input.authorId,
    text: input.text.trim().slice(0, 2000),
    parentId: input.parentId ?? null,
  });
  return id;
}
