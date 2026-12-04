import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { posts, hashtags } from "./social";

/**
 * Diaspora-inspired aspects (circles): named contact lists used as
 * private post audiences. Non-visual port of diaspora Aspect + AspectMembership.
 */
export const aspects = pgTable(
  "aspects",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    orderId: integer("order_id").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("aspects_user_name_uniq").on(t.userId, t.name),
    index("aspects_user_idx").on(t.userId),
  ],
);

export const aspectMemberships = pgTable(
  "aspect_memberships",
  {
    aspectId: text("aspect_id")
      .notNull()
      .references(() => aspects.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.aspectId, t.memberId] })],
);

/** Which aspects a non-public post is shared with */
export const postAspects = pgTable(
  "post_aspects",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    aspectId: text("aspect_id")
      .notNull()
      .references(() => aspects.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.aspectId] })],
);

/** Diaspora TagFollowing — subscribe to hashtags for a dedicated stream */
export const tagFollowings = pgTable(
  "tag_followings",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tag: text("tag")
      .notNull()
      .references(() => hashtags.tag, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tag] })],
);

/** Diaspora Poll attached to a status message / post */
export const polls = pgTable("polls", {
  id: text("id").primaryKey(),
  postId: text("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" })
    .unique(),
  question: text("question").notNull(),
  closed: boolean("closed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const pollAnswers = pgTable(
  "poll_answers",
  {
    id: text("id").primaryKey(),
    pollId: text("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    answer: text("answer").notNull(),
    voteCount: integer("vote_count").notNull().default(0),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("poll_answers_poll_idx").on(t.pollId)],
);

export const pollVotes = pgTable(
  "poll_votes",
  {
    pollId: text("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    answerId: text("answer_id")
      .notNull()
      .references(() => pollAnswers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.pollId, t.userId] })],
);
