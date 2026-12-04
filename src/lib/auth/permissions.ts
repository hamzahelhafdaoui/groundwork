import { and, eq, or, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { blocks, follows, user } from "@/lib/db/schema";

export type Audience =
  | "public"
  | "protected"
  | "unlisted"
  | "followers"
  | "mentioned"
  | "aspects";

export async function getBlockSets(viewerId: string | null) {
  if (!viewerId) {
    return { blockedByMe: new Set<string>(), blockedMe: new Set<string>() };
  }
  const rows = await db
    .select()
    .from(blocks)
    .where(or(eq(blocks.blockerId, viewerId), eq(blocks.blockedId, viewerId)));
  const blockedByMe = new Set<string>();
  const blockedMe = new Set<string>();
  for (const r of rows) {
    if (r.blockerId === viewerId) blockedByMe.add(r.blockedId);
    if (r.blockedId === viewerId) blockedMe.add(r.blockerId);
  }
  return { blockedByMe, blockedMe };
}

export async function isBlockedEitherWay(
  a: string,
  b: string,
): Promise<boolean> {
  const row = await db.query.blocks.findFirst({
    where: or(
      and(eq(blocks.blockerId, a), eq(blocks.blockedId, b)),
      and(eq(blocks.blockerId, b), eq(blocks.blockedId, a)),
    ),
  });
  return Boolean(row);
}

export async function getAcceptedFollowingIds(
  viewerId: string,
): Promise<Set<string>> {
  const rows = await db
    .select({ id: follows.followingId })
    .from(follows)
    .where(
      and(eq(follows.followerId, viewerId), eq(follows.status, "accepted")),
    );
  return new Set(rows.map((r) => r.id));
}

export async function canViewAuthorContent(opts: {
  viewerId: string | null;
  authorId: string;
  audience: Audience | string;
  authorVisibility?: string;
}): Promise<boolean> {
  const { viewerId, authorId, audience } = opts;

  if (viewerId && (await isBlockedEitherWay(viewerId, authorId))) {
    return false;
  }

  // Author always sees own content
  if (viewerId === authorId) return true;

  if (audience === "public" || audience === "unlisted") {
    // Unlisted is link-accessible but not the same as access-controlled private
    if (opts.authorVisibility === "protected" && audience === "public") {
      // Protected account: public posts still require accepted follow
      if (!viewerId) return false;
      const follow = await db.query.follows.findFirst({
        where: and(
          eq(follows.followerId, viewerId),
          eq(follows.followingId, authorId),
          eq(follows.status, "accepted"),
        ),
      });
      return Boolean(follow);
    }
    return true;
  }

  if (audience === "protected" || audience === "followers") {
    if (!viewerId) return false;
    const follow = await db.query.follows.findFirst({
      where: and(
        eq(follows.followerId, viewerId),
        eq(follows.followingId, authorId),
        eq(follows.status, "accepted"),
      ),
    });
    return Boolean(follow);
  }

  // mentioned — caller must check mention list separately
  if (audience === "mentioned") {
    return false;
  }

  // Diaspora-style aspects: membership checked via postAspects join
  if (audience === "aspects") {
    if (!viewerId) return false;
    // postId must be supplied by caller through a follow-up check when available
    return false;
  }

  return false;
}

export async function canViewAspectPost(opts: {
  viewerId: string | null;
  authorId: string;
  postId: string;
}): Promise<boolean> {
  if (!opts.viewerId) return false;
  if (opts.viewerId === opts.authorId) return true;
  if (await isBlockedEitherWay(opts.viewerId, opts.authorId)) return false;
  const { viewerInPostAspects } = await import("@/lib/modules/aspects");
  return viewerInPostAspects(opts.viewerId, opts.postId);
}

export async function getUsersByHandles(handles: string[]) {
  if (handles.length === 0) return [];
  return db
    .select()
    .from(user)
    .where(inArray(user.handle, handles.map((h) => h.toLowerCase())));
}
