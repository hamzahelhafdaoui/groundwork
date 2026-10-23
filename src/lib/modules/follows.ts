import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import { follows, notifications, user } from "@/lib/db/schema";
import { isBlockedEitherWay } from "@/lib/auth/permissions";

export async function followUser(followerId: string, followingId: string) {
  if (followerId === followingId) throw new Error("CANNOT_FOLLOW_SELF");
  if (await isBlockedEitherWay(followerId, followingId)) {
    throw new Error("BLOCKED");
  }

  const target = await db.query.user.findFirst({
    where: eq(user.id, followingId),
  });
  if (!target || target.deletedAt) throw new Error("NOT_FOUND");

  const status = target.visibility === "protected" ? "pending" : "accepted";

  await db
    .insert(follows)
    .values({ followerId, followingId, status })
    .onConflictDoUpdate({
      target: [follows.followerId, follows.followingId],
      set: { status },
    });

  await db.insert(notifications).values({
    id: newId("notif"),
    userId: followingId,
    actorId: followerId,
    type: status === "pending" ? "follow_request" : "follow",
    body:
      status === "pending"
        ? "requested to follow you"
        : "followed you",
  });

  return { status };
}

export async function unfollowUser(followerId: string, followingId: string) {
  await db
    .delete(follows)
    .where(
      and(
        eq(follows.followerId, followerId),
        eq(follows.followingId, followingId),
      ),
    );
  return { ok: true };
}

export async function acceptFollowRequest(
  userId: string,
  followerId: string,
) {
  await db
    .update(follows)
    .set({ status: "accepted" })
    .where(
      and(
        eq(follows.followerId, followerId),
        eq(follows.followingId, userId),
        eq(follows.status, "pending"),
      ),
    );
  return { ok: true };
}

export async function blockUser(blockerId: string, blockedId: string) {
  if (blockerId === blockedId) throw new Error("CANNOT_BLOCK_SELF");
  const { blocks } = await import("@/lib/db/schema");
  await db
    .insert(blocks)
    .values({ blockerId, blockedId })
    .onConflictDoNothing();
  // Remove follow relationships both ways
  await db
    .delete(follows)
    .where(
      and(
        eq(follows.followerId, blockerId),
        eq(follows.followingId, blockedId),
      ),
    );
  await db
    .delete(follows)
    .where(
      and(
        eq(follows.followerId, blockedId),
        eq(follows.followingId, blockerId),
      ),
    );
  return { ok: true };
}
