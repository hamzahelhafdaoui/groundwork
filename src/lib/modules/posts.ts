import { and, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import {
  drafts,
  hashtags,
  likes,
  mutes,
  notifications,
  postHashtags,
  postMedia,
  posts,
  user,
} from "@/lib/db/schema";
import {
  canViewAuthorContent,
  getAcceptedFollowingIds,
  getBlockSets,
  getUsersByHandles,
} from "@/lib/auth/permissions";
import {
  countPostCharacters,
  extractFirstUrl,
  extractHashtags,
  extractMentions,
} from "@/lib/utils/text";
import { fetchLinkPreview } from "@/lib/media/link-preview";

const CHAR_LIMIT = Number(process.env.POST_CHAR_LIMIT ?? 280);

export type CreatePostInput = {
  authorId: string;
  text: string;
  audience?: string;
  /** Diaspora-style aspect (circle) IDs when audience === "aspects" */
  aspectIds?: string[];
  /** Optional poll attached at publish time */
  poll?: { question: string; answers: string[] } | null;
  contentWarning?: string | null;
  replyToId?: string | null;
  quoteOfId?: string | null;
  repostOfId?: string | null;
  isRepost?: boolean;
  threadId?: string | null;
  threadPosition?: number | null;
  articleId?: string | null;
  videoId?: string | null;
  campaignId?: string | null;
  pdfId?: string | null;
  trainingRoomId?: string | null;
  media?: Array<{
    storageKey: string;
    mimeType: string;
    byteSize: number;
    altText?: string;
    width?: number;
    height?: number;
  }>;
};

export async function createPost(input: CreatePostInput) {
  const text = input.text.trim();
  const characterCount = countPostCharacters(text);
  if (!input.isRepost && characterCount > CHAR_LIMIT) {
    throw new Error(`CHAR_LIMIT:${CHAR_LIMIT}`);
  }
  if (
    !input.isRepost &&
    !text &&
    !(input.media && input.media.length) &&
    !input.articleId &&
    !input.videoId &&
    !input.campaignId &&
    !input.pdfId &&
    !input.quoteOfId &&
    !input.poll
  ) {
    throw new Error("EMPTY_POST");
  }

  const audience = input.audience ?? "public";
  if (audience === "aspects") {
    if (!input.aspectIds?.length) throw new Error("ASPECTS_REQUIRED");
  }
  if (input.media && input.media.length > Number(process.env.POST_MAX_IMAGES ?? 4)) {
    throw new Error("TOO_MANY_IMAGES");
  }

  let rootId: string | null = null;
  if (input.replyToId) {
    const parent = await db.query.posts.findFirst({
      where: eq(posts.id, input.replyToId),
    });
    if (!parent || parent.deletedAt) throw new Error("PARENT_NOT_FOUND");
    rootId = parent.rootId ?? parent.id;
  }

  // Auto-attach link preview for the first public URL (never for private DMs)
  let linkPreview: Awaited<ReturnType<typeof fetchLinkPreview>> = null;
  const firstUrl = extractFirstUrl(text);
  if (firstUrl && audience === "public") {
    try {
      linkPreview = await fetchLinkPreview(firstUrl);
    } catch {
      linkPreview = null;
    }
  }

  const id = newId("post");
  await db.insert(posts).values({
    id,
    authorId: input.authorId,
    text,
    characterCount,
    audience,
    contentWarning: input.contentWarning ?? null,
    replyToId: input.replyToId ?? null,
    rootId,
    quoteOfId: input.quoteOfId ?? null,
    isRepost: Boolean(input.isRepost),
    repostOfId: input.repostOfId ?? null,
    threadId: input.threadId ?? null,
    threadPosition: input.threadPosition ?? null,
    articleId: input.articleId ?? null,
    videoId: input.videoId ?? null,
    campaignId: input.campaignId ?? null,
    pdfId: input.pdfId ?? null,
    trainingRoomId: input.trainingRoomId ?? null,
    linkPreview: linkPreview ?? undefined,
  });

  if (input.media?.length) {
    await db.insert(postMedia).values(
      input.media.map((m, i) => ({
        id: newId("media"),
        postId: id,
        storageKey: m.storageKey,
        mimeType: m.mimeType,
        byteSize: m.byteSize,
        altText: m.altText ?? "",
        width: m.width,
        height: m.height,
        position: i,
      })),
    );
  }

  const tags = extractHashtags(text);
  for (const tag of tags) {
    await db
      .insert(hashtags)
      .values({ tag, postCount: 1 })
      .onConflictDoUpdate({
        target: hashtags.tag,
        set: {
          postCount: sql`${hashtags.postCount} + 1`,
          updatedAt: new Date(),
        },
      });
    await db.insert(postHashtags).values({ postId: id, tag }).onConflictDoNothing();
  }

  const mentionHandles = extractMentions(text);
  if (mentionHandles.length) {
    const mentioned = await getUsersByHandles(mentionHandles);
    for (const u of mentioned) {
      if (u.id === input.authorId) continue;
      await db.insert(notifications).values({
        id: newId("notif"),
        userId: u.id,
        actorId: input.authorId,
        type: "mention",
        body: "mentioned you in a post",
        postId: id,
      });
    }
  }

  if (input.replyToId) {
    const parent = await db.query.posts.findFirst({
      where: eq(posts.id, input.replyToId),
    });
    if (parent) {
      await db
        .update(posts)
        .set({ replyCount: sql`${posts.replyCount} + 1` })
        .where(eq(posts.id, parent.id));
      if (parent.authorId !== input.authorId) {
        await db.insert(notifications).values({
          id: newId("notif"),
          userId: parent.authorId,
          actorId: input.authorId,
          type: "reply",
          body: "replied to your post",
          postId: id,
        });
      }
    }
  }

  if (input.repostOfId) {
    await db
      .update(posts)
      .set({ repostCount: sql`${posts.repostCount} + 1` })
      .where(eq(posts.id, input.repostOfId));
  }

  if (audience === "aspects" && input.aspectIds?.length) {
    const { attachPostAspects } = await import("@/lib/modules/aspects");
    await attachPostAspects(input.authorId, id, input.aspectIds);
  }

  if (input.poll) {
    const { createPollForPost } = await import("@/lib/modules/polls");
    await createPollForPost(id, input.poll);
  }

  return getPostById(id, input.authorId);
}

export async function createThread(
  authorId: string,
  parts: Array<{ text: string; contentWarning?: string }>,
  audience = "public",
) {
  if (parts.length === 0) throw new Error("EMPTY_THREAD");
  const threadId = newId("thread");
  const draftId = newId("draft");
  await db.insert(drafts).values({
    id: draftId,
    userId: authorId,
    kind: "thread",
    payload: { parts, audience },
    status: "publishing",
  });

  try {
    const created = [];
    let firstId: string | null = null;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]!;
      const post = await createPost({
        authorId,
        text: p.text,
        contentWarning: p.contentWarning,
        audience,
        threadId,
        threadPosition: i,
        replyToId: i === 0 ? null : firstId,
      });
      if (i === 0) firstId = post!.id;
      created.push(post);
    }
    await db
      .update(drafts)
      .set({ status: "published", updatedAt: new Date() })
      .where(eq(drafts.id, draftId));
    return created;
  } catch (e) {
    await db
      .update(drafts)
      .set({
        status: "failed",
        errorMessage: e instanceof Error ? e.message : "unknown",
        updatedAt: new Date(),
      })
      .where(eq(drafts.id, draftId));
    throw e;
  }
}

export async function getPostById(id: string, viewerId: string | null) {
  const post = await db.query.posts.findFirst({
    where: and(eq(posts.id, id), isNull(posts.deletedAt)),
  });
  if (!post) return null;

  const author = await db.query.user.findFirst({
    where: eq(user.id, post.authorId),
  });
  if (!author || author.deletedAt) return null;

  if (post.audience === "aspects") {
    const { canViewAspectPost } = await import("@/lib/auth/permissions");
    const ok = await canViewAspectPost({
      viewerId,
      authorId: post.authorId,
      postId: post.id,
    });
    if (!ok) return null;
  } else {
    const allowed = await canViewAuthorContent({
      viewerId,
      authorId: post.authorId,
      audience: post.audience,
      authorVisibility: author.visibility,
    });
    if (!allowed) return null;
  }

  const media = await db
    .select()
    .from(postMedia)
    .where(eq(postMedia.postId, post.id));

  let likedByViewer = false;
  if (viewerId) {
    const like = await db.query.likes.findFirst({
      where: and(eq(likes.userId, viewerId), eq(likes.postId, post.id)),
    });
    likedByViewer = Boolean(like);
  }

  const { getPollByPostId } = await import("@/lib/modules/polls");
  const poll = await getPollByPostId(post.id, viewerId);

  return {
    ...post,
    author: {
      id: author.id,
      handle: author.handle,
      name: author.name,
      image: author.image,
      visibility: author.visibility,
    },
    media,
    likedByViewer,
    poll,
  };
}

export async function getFollowingFeed(
  viewerId: string,
  opts: { cursor?: string | null; limit?: number } = {},
) {
  const limit = opts.limit ?? 20;
  const following = await getAcceptedFollowingIds(viewerId);
  following.add(viewerId);
  const { blockedByMe, blockedMe } = await getBlockSets(viewerId);
  const blocked = new Set([...blockedByMe, ...blockedMe]);

  const authorIds = [...following].filter((id) => !blocked.has(id));
  if (authorIds.length === 0) return { items: [], nextCursor: null };

  const conditions = [
    inArray(posts.authorId, authorIds),
    isNull(posts.deletedAt),
    eq(posts.moderationState, "ok"),
    isNull(posts.replyToId),
  ];

  if (opts.cursor) {
    const cursorDate = new Date(opts.cursor);
    conditions.push(lt(posts.createdAt, cursorDate));
  }

  // Chronological — no recommendation insertion
  const rows = await db
    .select()
    .from(posts)
    .where(and(...conditions))
    .orderBy(desc(posts.createdAt))
    .limit(limit + 1);

  const muteRows = await db
    .select({ keyword: mutes.keyword, mutedId: mutes.mutedId })
    .from(mutes)
    .where(eq(mutes.muterId, viewerId));
  const keywords = muteRows
    .map((k) => k.keyword?.trim().toLowerCase())
    .filter((k): k is string => Boolean(k));
  // Diaspora-style person ignore: mute by user id
  const mutedPeople = new Set(
    muteRows.map((m) => m.mutedId).filter((id): id is string => Boolean(id)),
  );

  const page = rows.slice(0, limit);
  const items = [];
  for (const row of page) {
    if (mutedPeople.has(row.authorId)) continue;
    const full = await getPostById(row.id, viewerId);
    if (!full) continue;
    if (
      keywords.length &&
      keywords.some((k) => full.text.toLowerCase().includes(k))
    ) {
      continue;
    }
    items.push(full);
  }

  const nextCursor =
    rows.length > limit
      ? page[page.length - 1]?.createdAt.toISOString() ?? null
      : null;

  return { items, nextCursor, mode: "following" as const };
}

export async function toggleLike(userId: string, postId: string) {
  const post = await getPostById(postId, userId);
  if (!post) throw new Error("NOT_FOUND");

  const existing = await db.query.likes.findFirst({
    where: and(eq(likes.userId, userId), eq(likes.postId, postId)),
  });

  if (existing) {
    await db
      .delete(likes)
      .where(and(eq(likes.userId, userId), eq(likes.postId, postId)));
    await db
      .update(posts)
      .set({ likeCount: sql`GREATEST(${posts.likeCount} - 1, 0)` })
      .where(eq(posts.id, postId));
    return { liked: false };
  }

  await db.insert(likes).values({ userId, postId });
  await db
    .update(posts)
    .set({ likeCount: sql`${posts.likeCount} + 1` })
    .where(eq(posts.id, postId));

  if (post.authorId !== userId) {
    await db.insert(notifications).values({
      id: newId("notif"),
      userId: post.authorId,
      actorId: userId,
      type: "like",
      body: "liked your post",
      postId,
    });
  }
  return { liked: true };
}
