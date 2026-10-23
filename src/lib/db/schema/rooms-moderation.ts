import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const trainingRooms = pgTable(
  "training_rooms",
  {
    id: text("id").primaryKey(),
    hostId: text("host_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").default(""),
    subjects: jsonb("subjects").$type<string[]>().default([]),
    /** public | private */
    visibility: text("visibility").notNull().default("public"),
    /** scheduled | live | ended */
    status: text("status").notNull().default("scheduled"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    livekitRoomName: text("livekit_room_name"),
    /** E2EE required for private rooms when available */
    e2eeRequired: boolean("e2ee_required").notNull().default(false),
    recordingEnabled: boolean("recording_enabled").notNull().default(false),
    recordingNoticeAcknowledged: boolean("recording_notice_acknowledged")
      .notNull()
      .default(false),
    pinnedResource: jsonb("pinned_resource").$type<{
      type: "pdf" | "article" | "video" | "campaign" | "external";
      id?: string;
      url?: string;
      title: string;
    } | null>(),
    materials: jsonb("materials").$type<
      Array<{
        type: "pdf" | "article" | "video" | "campaign" | "external";
        id?: string;
        url?: string;
        title: string;
        approved: boolean;
      }>
    >().default([]),
    moderationState: text("moderation_state").notNull().default("ok"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("training_rooms_status_idx").on(t.status),
    index("training_rooms_scheduled_idx").on(t.scheduledAt),
  ],
);

export const trainingParticipants = pgTable(
  "training_participants",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id")
      .notNull()
      .references(() => trainingRooms.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** host | cohost | speaker | listener */
    role: text("role").notNull().default("listener"),
    /** none | requested | speaking */
    speakState: text("speak_state").notNull().default("none"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    leftAt: timestamp("left_at", { withTimezone: true }),
  },
  (t) => [index("training_participants_room_idx").on(t.roomId)],
);

/**
 * Messaging integration metadata only — NEVER plaintext message content.
 * Actual ciphertext lives in the Matrix homeserver / client store.
 */
export const messagingProfiles = pgTable("messaging_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  matrixUserId: text("matrix_user_id").unique(),
  deviceProvisioned: boolean("device_provisioned").notNull().default(false),
  keyBackupEnabled: boolean("key_backup_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reports = pgTable(
  "reports",
  {
    id: text("id").primaryKey(),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** post | account | article | video | campaign | training_room | pdf | message */
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    reasonCode: text("reason_code").notNull(),
    details: text("details"),
    /**
     * For message reports: user explicitly disclosed selected decrypted content.
     * Stored only after informed consent UI; never auto-decrypted by server.
     */
    disclosedContent: text("disclosed_content"),
    disclosureAcknowledged: boolean("disclosure_acknowledged").notNull().default(false),
    /** pending | in_review | actioned | dismissed | appealed */
    status: text("status").notNull().default("pending"),
    /** Allegation vs established finding */
    findingState: text("finding_state").notNull().default("allegation"),
    assignedModeratorId: text("assigned_moderator_id").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("reports_status_idx").on(t.status),
    index("reports_target_idx").on(t.targetType, t.targetId),
  ],
);

export const moderationActions = pgTable(
  "moderation_actions",
  {
    id: text("id").primaryKey(),
    reportId: text("report_id").references(() => reports.id),
    moderatorId: text("moderator_id")
      .notNull()
      .references(() => user.id),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    action: text("action").notNull(),
    reasonCode: text("reason_code").notNull(),
    notes: text("notes"),
    /** Separated from recommendation ranking */
    affectsRanking: boolean("affects_ranking").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("moderation_actions_target_idx").on(t.targetType, t.targetId)],
);

export const appeals = pgTable(
  "appeals",
  {
    id: text("id").primaryKey(),
    actionId: text("action_id")
      .notNull()
      .references(() => moderationActions.id),
    appellantId: text("appellant_id")
      .notNull()
      .references(() => user.id),
    statement: text("statement").notNull(),
    status: text("status").notNull().default("pending"),
    resolution: text("resolution"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("appeals_status_idx").on(t.status)],
);

export const rankingAuditLog = pgTable(
  "ranking_audit_log",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    policyVersion: text("policy_version").notNull(),
    feedMode: text("feed_mode").notNull(),
    decisions: jsonb("decisions").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ranking_audit_user_idx").on(t.userId, t.createdAt)],
);

export const notificationPrefs = pgTable("notification_prefs", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  replies: boolean("replies").notNull().default(true),
  mentions: boolean("mentions").notNull().default(true),
  follows: boolean("follows").notNull().default(true),
  campaignUpdates: boolean("campaign_updates").notNull().default(true),
  trainingReminders: boolean("training_reminders").notNull().default(true),
  messages: boolean("messages").notNull().default(true),
  /** Never include DM plaintext in push by default */
  messagePreviewInPush: boolean("message_preview_in_push").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimitBuckets = pgTable(
  "rate_limit_buckets",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull().default(0),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  },
);
