import { NextResponse } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import {
  articles,
  campaigns,
  follows,
  pdfDocuments,
  posts,
  user,
  videos,
} from "@/lib/db/schema";
import {
  canViewAuthorContent,
  getBlockSets,
} from "@/lib/auth/permissions";
import { getPostById } from "@/lib/modules/posts";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ handle: string }> },
) {
  const session = await getSession();
  const viewerId = session?.user?.id ?? null;
  const { handle } = await ctx.params;
  const profile = await db.query.user.findFirst({
    where: eq(user.handle, handle.toLowerCase()),
  });
  if (!profile || profile.deletedAt) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (viewerId) {
    const { blockedByMe, blockedMe } = await getBlockSets(viewerId);
    if (blockedByMe.has(profile.id) || blockedMe.has(profile.id)) {
      return NextResponse.json({ error: "unavailable" }, { status: 403 });
    }
  }

  const canSee = await canViewAuthorContent({
    viewerId,
    authorId: profile.id,
    audience: "public",
    authorVisibility: profile.visibility,
  });

  // Protected profiles: limited public card if not accepted follower
  const tab = new URL(req.url).searchParams.get("tab") ?? "posts";

  let followStatus: string | null = null;
  if (viewerId && viewerId !== profile.id) {
    const f = await db.query.follows.findFirst({
      where: and(
        eq(follows.followerId, viewerId),
        eq(follows.followingId, profile.id),
      ),
    });
    followStatus = f?.status ?? null;
  }

  const publicCard = {
    id: profile.id,
    handle: profile.handle,
    name: profile.name,
    image: profile.image,
    bannerUrl: profile.bannerUrl,
    bio: canSee || profile.visibility === "public" ? profile.bio : null,
    websiteUrl: canSee ? profile.websiteUrl : null,
    visibility: profile.visibility,
    locale: profile.locale,
    followStatus,
    isSelf: viewerId === profile.id,
  };

  if (!canSee && profile.visibility === "protected" && viewerId !== profile.id) {
    return NextResponse.json({
      profile: publicCard,
      locked: true,
      items: [],
    });
  }

  let items: unknown[] = [];
  if (tab === "posts") {
    const rows = await db
      .select()
      .from(posts)
      .where(
        and(
          eq(posts.authorId, profile.id),
          isNull(posts.deletedAt),
          isNull(posts.replyToId),
        ),
      )
      .orderBy(desc(posts.createdAt))
      .limit(30);
    for (const r of rows) {
      const full = await getPostById(r.id, viewerId);
      if (full) items.push(full);
    }
  } else if (tab === "articles") {
    items = await db
      .select()
      .from(articles)
      .where(
        and(
          eq(articles.authorId, profile.id),
          eq(articles.status, "published"),
          isNull(articles.deletedAt),
        ),
      )
      .orderBy(desc(articles.publishedAt))
      .limit(30);
  } else if (tab === "videos") {
    items = await db
      .select()
      .from(videos)
      .where(
        and(
          eq(videos.authorId, profile.id),
          eq(videos.processingState, "ready"),
          isNull(videos.deletedAt),
        ),
      )
      .orderBy(desc(videos.publishedAt))
      .limit(30);
  } else if (tab === "campaigns") {
    items = await db
      .select()
      .from(campaigns)
      .where(
        and(
          eq(campaigns.organizerId, profile.id),
          isNull(campaigns.deletedAt),
        ),
      )
      .orderBy(desc(campaigns.updatedAt))
      .limit(30);
  } else if (tab === "resources") {
    items = await db
      .select()
      .from(pdfDocuments)
      .where(
        and(
          eq(pdfDocuments.uploaderId, profile.id),
          eq(pdfDocuments.processingState, "ready"),
          isNull(pdfDocuments.deletedAt),
        ),
      )
      .orderBy(desc(pdfDocuments.createdAt))
      .limit(30);
  }

  return NextResponse.json({ profile: publicCard, locked: false, items, tab });
}
