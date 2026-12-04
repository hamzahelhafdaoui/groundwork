import { and, desc, eq, isNull, count } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import {
  campaigns,
  campaignUpdates,
  discoverSettings,
  follows,
  posts,
  rankingAuditLog,
  recommendationFeedback,
  user,
  userInterests,
} from "@/lib/db/schema";
import { getBlockSets, getAcceptedFollowingIds } from "@/lib/auth/permissions";
import {
  allocateDiscoverPage,
  RANKING_POLICY,
  type FeedCandidate,
} from "@/lib/ranking/policy";
import { getPostById, getFollowingFeed } from "./posts";

export async function getFeed(
  viewerId: string | null,
  mode: "following" | "discover" | "mutual_aid" | "tags",
  cursor?: string | null,
) {
  if (mode === "following") {
    if (!viewerId) return { items: [], nextCursor: null, mode };
    return getFollowingFeed(viewerId, { cursor });
  }

  if (mode === "mutual_aid") {
    return getMutualAidFeed(viewerId, cursor);
  }

  if (mode === "tags") {
    if (!viewerId) return { items: [], nextCursor: null, mode };
    const { getFollowedTagFeed } = await import("@/lib/modules/tag-followings");
    return getFollowedTagFeed(viewerId, { cursor });
  }

  return getDiscoverFeed(viewerId, cursor);
}

async function getMutualAidFeed(viewerId: string | null, cursor?: string | null) {
  const { blockedByMe, blockedMe } = viewerId
    ? await getBlockSets(viewerId)
    : { blockedByMe: new Set<string>(), blockedMe: new Set<string>() };
  const blocked = new Set([...blockedByMe, ...blockedMe]);

  const rows = await db
    .select()
    .from(campaigns)
    .where(
      and(
        eq(campaigns.audience, "public"),
        eq(campaigns.status, "active"),
        eq(campaigns.moderationState, "ok"),
        isNull(campaigns.deletedAt),
      ),
    )
    .orderBy(desc(campaigns.updatedAt))
    .limit(30);

  const items = [];
  for (const c of rows) {
    if (blocked.has(c.organizerId)) continue;
    if (cursor && c.updatedAt.toISOString() >= cursor) continue;
    const organizer = await db.query.user.findFirst({
      where: eq(user.id, c.organizerId),
    });
    items.push({
      type: "campaign" as const,
      campaign: c,
      organizer: organizer
        ? {
            id: organizer.id,
            handle: organizer.handle,
            name: organizer.name,
            image: organizer.image,
          }
        : null,
    });
    if (items.length >= 20) break;
  }

  return {
    items,
    nextCursor: items.length
      ? (items[items.length - 1] as { campaign: { updatedAt: Date } }).campaign
          .updatedAt.toISOString()
      : null,
    mode: "mutual_aid" as const,
  };
}

async function getDiscoverFeed(viewerId: string | null, _cursor?: string | null) {
  const settingsRow = viewerId
    ? await db.query.discoverSettings.findFirst({
        where: eq(discoverSettings.userId, viewerId),
      })
    : null;

  const mutualAidShare =
    (settingsRow?.mutualAidShare ??
      Number(process.env.MUTUAL_AID_DISCOVER_SHARE ?? 0.2) * 100) / 100;

  const interests = viewerId
    ? (
        await db
          .select()
          .from(userInterests)
          .where(eq(userInterests.userId, viewerId))
      ).map((i) => i.topic)
    : [];

  const feedback = viewerId
    ? await db
        .select()
        .from(recommendationFeedback)
        .where(eq(recommendationFeedback.userId, viewerId))
    : [];

  const showLessEntityIds = new Set(
    feedback.filter((f) => f.action === "show_less").map((f) => f.entityId),
  );
  const showLessAuthorIds = new Set<string>();

  const { blockedByMe, blockedMe } = viewerId
    ? await getBlockSets(viewerId)
    : { blockedByMe: new Set<string>(), blockedMe: new Set<string>() };
  const blocked = new Set([...blockedByMe, ...blockedMe]);

  const following = viewerId
    ? await getAcceptedFollowingIds(viewerId)
    : new Set<string>();

  // Public posts not solely from giant accounts — underexposure via follow count proxy
  const recentPosts = await db
    .select()
    .from(posts)
    .where(
      and(
        eq(posts.audience, "public"),
        eq(posts.moderationState, "ok"),
        isNull(posts.deletedAt),
        isNull(posts.replyToId),
      ),
    )
    .orderBy(desc(posts.createdAt))
    .limit(80);

  const authorFollowCounts = new Map<string, number>();
  for (const p of recentPosts) {
    if (!authorFollowCounts.has(p.authorId)) {
      const [row] = await db
        .select({ c: count() })
        .from(follows)
        .where(
          and(
            eq(follows.followingId, p.authorId),
            eq(follows.status, "accepted"),
          ),
        );
      authorFollowCounts.set(p.authorId, Number(row?.c ?? 0));
    }
  }

  const candidates: FeedCandidate[] = [];

  for (const p of recentPosts) {
    if (blocked.has(p.authorId)) continue;
    const author = await db.query.user.findFirst({
      where: eq(user.id, p.authorId),
    });
    if (!author || author.visibility === "protected") continue;
    const fc = authorFollowCounts.get(p.authorId) ?? 0;
    candidates.push({
      id: p.id,
      type: "post",
      authorId: p.authorId,
      createdAt: p.createdAt,
      topics: [],
      isCampaignRelated: Boolean(p.campaignId),
      isUnderexposedAuthor: fc < 50 && !following.has(p.authorId),
      urgencyScore: 0,
      moderationState: p.moderationState,
      explanationKeys: [],
    });
  }

  const activeCampaigns = await db
    .select()
    .from(campaigns)
    .where(
      and(
        eq(campaigns.audience, "public"),
        eq(campaigns.status, "active"),
        eq(campaigns.moderationState, "ok"),
        isNull(campaigns.deletedAt),
      ),
    )
    .orderBy(desc(campaigns.updatedAt))
    .limit(40);

  for (const c of activeCampaigns) {
    if (blocked.has(c.organizerId)) continue;
    // Do NOT prioritize by money raised or engagement
    candidates.push({
      id: c.id,
      type: "campaign",
      authorId: c.organizerId,
      createdAt: c.updatedAt,
      topics: [c.category],
      isCampaignRelated: true,
      isUnderexposedAuthor: true,
      urgencyScore: c.category === "emergency" || c.category === "disaster" ? 0.8 : 0.3,
      moderationState: c.moderationState,
      explanationKeys: ["mutual_aid_allocation"],
    });
  }

  const updates = await db
    .select()
    .from(campaignUpdates)
    .orderBy(desc(campaignUpdates.createdAt))
    .limit(20);

  for (const u of updates) {
    candidates.push({
      id: u.id,
      type: "campaign_update",
      authorId: u.authorId,
      createdAt: u.createdAt,
      topics: [],
      isCampaignRelated: true,
      isUnderexposedAuthor: false,
      urgencyScore: 0.4,
      moderationState: "ok",
      explanationKeys: ["campaign_update"],
    });
  }

  const allocated = allocateDiscoverPage(candidates, {
    mutualAidShare,
    interests,
    showLessEntityIds,
    showLessAuthorIds,
  });

  if (viewerId) {
    await db.insert(rankingAuditLog).values({
      id: newId("rank"),
      userId: viewerId,
      policyVersion: process.env.RANKING_POLICY_VERSION ?? RANKING_POLICY.version,
      feedMode: "discover",
      decisions: allocated.map((a) => ({
        id: a.id,
        type: a.type,
        score: a.score,
        reasons: a.reasons,
      })),
    });
  }

  const items = [];
  for (const a of allocated) {
    if (a.type === "post") {
      const full = await getPostById(a.id, viewerId);
      if (full) {
        items.push({
          type: "post" as const,
          post: full,
          why: a.why,
          policyVersion: RANKING_POLICY.version,
        });
      }
    } else if (a.type === "campaign") {
      const c = activeCampaigns.find((x) => x.id === a.id);
      if (c) {
        const organizer = await db.query.user.findFirst({
          where: eq(user.id, c.organizerId),
        });
        items.push({
          type: "campaign" as const,
          campaign: c,
          organizer: organizer
            ? {
                id: organizer.id,
                handle: organizer.handle,
                name: organizer.name,
                image: organizer.image,
              }
            : null,
          why: a.why,
          policyVersion: RANKING_POLICY.version,
        });
      }
    } else if (a.type === "campaign_update") {
      const u = updates.find((x) => x.id === a.id);
      if (u) {
        items.push({
          type: "campaign_update" as const,
          update: u,
          why: a.why,
          policyVersion: RANKING_POLICY.version,
        });
      }
    }
  }

  return {
    items,
    nextCursor: null,
    mode: "discover" as const,
    policyVersion: RANKING_POLICY.version,
    mutualAidShare,
  };
}
