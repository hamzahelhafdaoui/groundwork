import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  hashtags,
  postHashtags,
  posts,
  tagFollowings,
} from "@/lib/db/schema";
import { getPostById } from "@/lib/modules/posts";
import { getBlockSets } from "@/lib/auth/permissions";

function normalizeTag(name: string): string {
  return name.trim().replace(/^#/, "").toLowerCase().slice(0, 64);
}

export async function listFollowedTags(userId: string) {
  return db
    .select({ tag: tagFollowings.tag, createdAt: tagFollowings.createdAt })
    .from(tagFollowings)
    .where(eq(tagFollowings.userId, userId))
    .orderBy(desc(tagFollowings.createdAt));
}

export async function followTag(userId: string, name: string) {
  const tag = normalizeTag(name);
  if (!tag) throw new Error("TAG_REQUIRED");
  await db
    .insert(hashtags)
    .values({ tag, postCount: 0 })
    .onConflictDoNothing();
  await db
    .insert(tagFollowings)
    .values({ userId, tag })
    .onConflictDoNothing();
  return { tag };
}

export async function unfollowTag(userId: string, name: string) {
  const tag = normalizeTag(name);
  await db
    .delete(tagFollowings)
    .where(and(eq(tagFollowings.userId, userId), eq(tagFollowings.tag, tag)));
}

/** Diaspora Stream::FollowedTag — chronological posts matching followed tags */
export async function getFollowedTagFeed(
  viewerId: string,
  opts: { cursor?: string | null; limit?: number } = {},
) {
  const limit = opts.limit ?? 20;
  const followed = await listFollowedTags(viewerId);
  if (!followed.length) return { items: [], nextCursor: null, mode: "tags" as const };

  const tags = followed.map((f) => f.tag);
  const { blockedByMe, blockedMe } = await getBlockSets(viewerId);
  const blocked = new Set([...blockedByMe, ...blockedMe]);

  const linked = await db
    .select({ postId: postHashtags.postId })
    .from(postHashtags)
    .where(inArray(postHashtags.tag, tags));
  const postIds = [...new Set(linked.map((l) => l.postId))];
  if (!postIds.length) return { items: [], nextCursor: null, mode: "tags" as const };

  const rows = await db
    .select()
    .from(posts)
    .where(
      and(
        inArray(posts.id, postIds),
        isNull(posts.deletedAt),
        eq(posts.moderationState, "ok"),
        eq(posts.audience, "public"),
        isNull(posts.replyToId),
      ),
    )
    .orderBy(desc(posts.createdAt))
    .limit(limit + 20);

  const items = [];
  for (const row of rows) {
    if (opts.cursor && row.createdAt.toISOString() >= opts.cursor) continue;
    if (blocked.has(row.authorId)) continue;
    const full = await getPostById(row.id, viewerId);
    if (full) items.push(full);
    if (items.length >= limit) break;
  }

  return {
    items,
    nextCursor: items.length
      ? (items[items.length - 1] as { createdAt: Date }).createdAt.toISOString()
      : null,
    mode: "tags" as const,
  };
}
