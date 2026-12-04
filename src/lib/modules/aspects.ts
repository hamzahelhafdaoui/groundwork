import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import {
  aspectMemberships,
  aspects,
  postAspects,
  user,
} from "@/lib/db/schema";

export async function listAspects(userId: string) {
  const rows = await db
    .select()
    .from(aspects)
    .where(eq(aspects.userId, userId))
    .orderBy(asc(aspects.orderId), asc(aspects.name));

  const result = [];
  for (const a of rows) {
    const members = await db
      .select({
        id: user.id,
        handle: user.handle,
        name: user.name,
      })
      .from(aspectMemberships)
      .innerJoin(user, eq(user.id, aspectMemberships.memberId))
      .where(eq(aspectMemberships.aspectId, a.id));
    result.push({ ...a, members, memberCount: members.length });
  }
  return result;
}

export async function createAspect(userId: string, name: string) {
  const cleaned = name.trim().slice(0, 40);
  if (!cleaned) throw new Error("NAME_REQUIRED");
  const existing = await db.query.aspects.findFirst({
    where: and(eq(aspects.userId, userId), eq(aspects.name, cleaned)),
  });
  if (existing) throw new Error("DUPLICATE_ASPECT");

  const maxOrder = await db
    .select({ orderId: aspects.orderId })
    .from(aspects)
    .where(eq(aspects.userId, userId));
  const orderId =
    maxOrder.reduce((m, r) => Math.max(m, r.orderId), 0) + 1;

  const id = newId("asp");
  await db.insert(aspects).values({
    id,
    userId,
    name: cleaned,
    orderId,
  });
  return { id, name: cleaned, orderId, members: [], memberCount: 0 };
}

export async function deleteAspect(userId: string, aspectId: string) {
  const row = await db.query.aspects.findFirst({
    where: and(eq(aspects.id, aspectId), eq(aspects.userId, userId)),
  });
  if (!row) throw new Error("NOT_FOUND");
  await db.delete(aspects).where(eq(aspects.id, aspectId));
}

export async function addAspectMember(
  userId: string,
  aspectId: string,
  memberId: string,
) {
  const aspect = await db.query.aspects.findFirst({
    where: and(eq(aspects.id, aspectId), eq(aspects.userId, userId)),
  });
  if (!aspect) throw new Error("NOT_FOUND");
  if (memberId === userId) throw new Error("CANNOT_ADD_SELF");
  await db
    .insert(aspectMemberships)
    .values({ aspectId, memberId })
    .onConflictDoNothing();
}

export async function removeAspectMember(
  userId: string,
  aspectId: string,
  memberId: string,
) {
  const aspect = await db.query.aspects.findFirst({
    where: and(eq(aspects.id, aspectId), eq(aspects.userId, userId)),
  });
  if (!aspect) throw new Error("NOT_FOUND");
  await db
    .delete(aspectMemberships)
    .where(
      and(
        eq(aspectMemberships.aspectId, aspectId),
        eq(aspectMemberships.memberId, memberId),
      ),
    );
}

/** Member ids across selected aspects owned by author */
export async function getAspectMemberIds(
  authorId: string,
  aspectIds: string[],
): Promise<Set<string>> {
  if (!aspectIds.length) return new Set();
  const owned = await db
    .select({ id: aspects.id })
    .from(aspects)
    .where(and(eq(aspects.userId, authorId), inArray(aspects.id, aspectIds)));
  const ownedIds = owned.map((a) => a.id);
  if (!ownedIds.length) return new Set();
  const members = await db
    .select({ memberId: aspectMemberships.memberId })
    .from(aspectMemberships)
    .where(inArray(aspectMemberships.aspectId, ownedIds));
  return new Set(members.map((m) => m.memberId));
}

export async function viewerInPostAspects(
  viewerId: string,
  postId: string,
): Promise<boolean> {
  const rows = await db
    .select({ aspectId: postAspects.aspectId })
    .from(postAspects)
    .where(eq(postAspects.postId, postId));
  if (!rows.length) return false;
  const membership = await db
    .select({ aspectId: aspectMemberships.aspectId })
    .from(aspectMemberships)
    .where(
      and(
        eq(aspectMemberships.memberId, viewerId),
        inArray(
          aspectMemberships.aspectId,
          rows.map((r) => r.aspectId),
        ),
      ),
    )
    .limit(1);
  return membership.length > 0;
}

export async function attachPostAspects(
  authorId: string,
  postId: string,
  aspectIds: string[],
) {
  if (!aspectIds.length) return;
  const owned = await db
    .select({ id: aspects.id })
    .from(aspects)
    .where(and(eq(aspects.userId, authorId), inArray(aspects.id, aspectIds)));
  if (!owned.length) throw new Error("BAD_ASPECTS");
  await db.insert(postAspects).values(
    owned.map((a) => ({ postId, aspectId: a.id })),
  );
}
