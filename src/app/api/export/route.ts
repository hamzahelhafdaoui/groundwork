import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import {
  articles,
  bookmarks,
  campaigns,
  follows,
  likes,
  posts,
  user,
} from "@/lib/db/schema";

/**
 * Authenticated account export. Never includes Matrix DM bodies —
 * those exist only on the client when E2EE is configured.
 */
export async function GET() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const uid = session.user.id;
  const profile = await db.query.user.findFirst({
    where: eq(user.id, uid),
  });

  const [
    myPosts,
    myArticles,
    myCampaigns,
    myLikes,
    myBookmarks,
    following,
    followers,
  ] = await Promise.all([
    db
      .select({
        id: posts.id,
        text: posts.text,
        audience: posts.audience,
        createdAt: posts.createdAt,
      })
      .from(posts)
      .where(and(eq(posts.authorId, uid), isNull(posts.deletedAt))),
    db
      .select({
        id: articles.id,
        title: articles.title,
        status: articles.status,
        createdAt: articles.createdAt,
      })
      .from(articles)
      .where(and(eq(articles.authorId, uid), isNull(articles.deletedAt))),
    db
      .select({
        id: campaigns.id,
        title: campaigns.title,
        status: campaigns.status,
        createdAt: campaigns.createdAt,
      })
      .from(campaigns)
      .where(and(eq(campaigns.organizerId, uid), isNull(campaigns.deletedAt))),
    db.select({ postId: likes.postId }).from(likes).where(eq(likes.userId, uid)),
    db
      .select({ postId: bookmarks.postId })
      .from(bookmarks)
      .where(eq(bookmarks.userId, uid)),
    db
      .select({ followingId: follows.followingId, status: follows.status })
      .from(follows)
      .where(eq(follows.followerId, uid)),
    db
      .select({ followerId: follows.followerId, status: follows.status })
      .from(follows)
      .where(eq(follows.followingId, uid)),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    notice:
      "Encrypted direct messages are not included. Export decrypted DMs from a Matrix client if needed.",
    account: profile
      ? {
          id: profile.id,
          handle: profile.handle,
          name: profile.name,
          email: profile.email,
          bio: profile.bio,
          createdAt: profile.createdAt,
        }
      : null,
    posts: myPosts,
    articles: myArticles,
    campaigns: myCampaigns,
    likes: myLikes,
    bookmarks: myBookmarks,
    following,
    followers,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="groundwork-export-${uid}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
