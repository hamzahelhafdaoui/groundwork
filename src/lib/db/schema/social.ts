import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

/** Audience: public | protected | unlisted | followers | mentioned */
export const posts = pgTable(
  "posts",
  {
    id: text("id").primaryKey(),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    text: text("text").notNull().default(""),
    /** grapheme/url-weighted count at publish time */
    characterCount: integer("character_count").notNull().default(0),
    audience: text("audience").notNull().default("public"),
    contentWarning: text("content_warning"),
    replyToId: text("reply_to_id"),
    rootId: text("root_id"),
    /** quote / repost target */
    quoteOfId: text("quote_of_id"),
    isRepost: boolean("is_repost").notNull().default(false),
    repostOfId: text("repost_of_id"),
    threadId: text("thread_id"),
    threadPosition: integer("thread_position"),
    pinned: boolean("pinned").notNull().default(false),
    likeCount: integer("like_count").notNull().default(0),
    replyCount: integer("reply_count").notNull().default(0),
    repostCount: integer("repost_count").notNull().default(0),
    bookmarkCount: integer("bookmark_count").notNull().default(0),
    /** attached shareable objects */
    articleId: text("article_id"),
    videoId: text("video_id"),
    campaignId: text("campaign_id"),
    pdfId: text("pdf_id"),
    trainingRoomId: text("training_room_id"),
    linkPreview: jsonb("link_preview").$type<{
      url: string;
      title?: string;
      description?: string;
      imageUrl?: string;
      domain?: string;
    } | null>(),
    moderationState: text("moderation_state").notNull().default("ok"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("posts_author_created_idx").on(t.authorId, t.createdAt),
    index("posts_root_idx").on(t.rootId),
    index("posts_created_idx").on(t.createdAt),
    index("posts_thread_idx").on(t.threadId),
  ],
);

export const postMedia = pgTable(
  "post_media",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    width: integer("width"),
    height: integer("height"),
    byteSize: integer("byte_size").notNull(),
    altText: text("alt_text").default(""),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("post_media_post_idx").on(t.postId)],
);

export const follows = pgTable(
  "follows",
  {
    followerId: text("follower_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    followingId: text("following_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** pending | accepted */
    status: text("status").notNull().default("accepted"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    index("follows_following_idx").on(t.followingId),
  ],
);

export const likes = pgTable(
  "likes",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    postId: text("post_id").references(() => posts.id, { onDelete: "cascade" }),
    articleId: text("article_id"),
    videoId: text("video_id"),
    pdfId: text("pdf_id"),
    campaignId: text("campaign_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    id: text("id").primaryKey(),
  },
  (t) => [index("bookmarks_user_idx").on(t.userId)],
);

export const blocks = pgTable(
  "blocks",
  {
    blockerId: text("blocker_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] })],
);

export const mutes = pgTable(
  "mutes",
  {
    muterId: text("muter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    mutedId: text("muted_id").references(() => user.id, { onDelete: "cascade" }),
    keyword: text("keyword"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    id: text("id").primaryKey(),
  },
  (t) => [index("mutes_muter_idx").on(t.muterId)],
);

export const hashtags = pgTable("hashtags", {
  tag: text("tag").primaryKey(),
  postCount: integer("post_count").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const postHashtags = pgTable(
  "post_hashtags",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tag: text("tag")
      .notNull()
      .references(() => hashtags.tag, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tag] })],
);

export const notifications = pgTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    /** reply | mention | follow | follow_request | like | repost | campaign_update | training_reminder | message | system */
    type: text("type").notNull(),
    /** Privacy-preserving default text — never include DM plaintext */
    body: text("body").notNull(),
    postId: text("post_id"),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("notifications_user_created_idx").on(t.userId, t.createdAt),
  ],
);

export const drafts = pgTable(
  "drafts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** post | thread | article */
    kind: text("kind").notNull().default("post"),
    payload: jsonb("payload").notNull(),
    /** pending | publishing | failed | published */
    status: text("status").notNull().default("pending"),
    errorMessage: text("error_message"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("drafts_user_idx").on(t.userId)],
);

export const userInterests = pgTable(
  "user_interests",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    topic: text("topic").notNull(),
    weight: integer("weight").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("user_interests_uniq").on(t.userId, t.topic),
  ],
);

export const recommendationFeedback = pgTable(
  "recommendation_feedback",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    /** show_less | not_interested | why */
    action: text("action").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rec_feedback_user_idx").on(t.userId)],
);

export const discoverSettings = pgTable("discover_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  mutualAidShare: integer("mutual_aid_share").notNull().default(20),
  enableDiscover: boolean("enable_discover").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
