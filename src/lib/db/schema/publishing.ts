import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const articles = pgTable(
  "articles",
  {
    id: text("id").primaryKey(),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    /** TipTap/ProseMirror JSON — never unrestricted HTML */
    contentJson: jsonb("content_json").notNull(),
    /** Sanitized HTML derived from contentJson for rendering */
    contentHtml: text("content_html").notNull().default(""),
    excerpt: text("excerpt").default(""),
    coverImageUrl: text("cover_image_url"),
    audience: text("audience").notNull().default("public"),
    /** draft | published | archived */
    status: text("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    revision: integer("revision").notNull().default(1),
    language: text("language").notNull().default("en"),
    moderationState: text("moderation_state").notNull().default("ok"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("articles_author_slug_idx").on(t.authorId, t.slug),
    index("articles_published_idx").on(t.publishedAt),
  ],
);

export const articleRevisions = pgTable(
  "article_revisions",
  {
    id: text("id").primaryKey(),
    articleId: text("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    title: text("title").notNull(),
    contentJson: jsonb("content_json").notNull(),
    contentHtml: text("content_html").notNull(),
    editorId: text("editor_id")
      .notNull()
      .references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("article_revisions_article_idx").on(t.articleId)],
);

export const articleComments = pgTable(
  "article_comments",
  {
    id: text("id").primaryKey(),
    articleId: text("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    text: text("text").notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("article_comments_article_idx").on(t.articleId)],
);

export const videos = pgTable(
  "videos",
  {
    id: text("id").primaryKey(),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").default(""),
    /** public | protected | unlisted */
    audience: text("audience").notNull().default("public"),
    thumbnailUrl: text("thumbnail_url"),
    originalKey: text("original_key"),
    /** uploading | processing | ready | failed */
    processingState: text("processing_state").notNull().default("uploading"),
    processingError: text("processing_error"),
    uploadProgress: integer("upload_progress").notNull().default(0),
    durationSeconds: integer("duration_seconds"),
    captionsText: text("captions_text"),
    transcriptText: text("transcript_text"),
    renditions: jsonb("renditions").$type<
      Array<{ quality: string; url: string; width: number; height: number }>
    >().default([]),
    byteSize: integer("byte_size"),
    mimeType: text("mime_type"),
    language: text("language").notNull().default("en"),
    moderationState: text("moderation_state").notNull().default("ok"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("videos_author_idx").on(t.authorId),
    index("videos_published_idx").on(t.publishedAt),
  ],
);

export const campaigns = pgTable(
  "campaigns",
  {
    id: text("id").primaryKey(),
    organizerId: text("organizer_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull(),
    beneficiaryDescription: text("beneficiary_description"),
    /** emergency | recurring | food | housing | medical | education | disaster | infrastructure | other */
    category: text("category").notNull(),
    /** broad location only — never precise address by default */
    locationLabel: text("location_label"),
    currency: text("currency").notNull().default("USD"),
    goalAmountCents: integer("goal_amount_cents"),
    /** confirmed_provider | organizer_reported | unavailable */
    totalSource: text("total_source").notNull().default("unavailable"),
    reportedTotalCents: integer("reported_total_cents"),
    confirmedTotalCents: integer("confirmed_total_cents"),
    totalsUpdatedAt: timestamp("totals_updated_at", { withTimezone: true }),
    donationUrl: text("donation_url"),
    donationDomain: text("donation_domain"),
    /** ongoing funds may have null endsAt */
    endsAt: timestamp("ends_at", { withTimezone: true }),
    audience: text("audience").notNull().default("public"),
    status: text("status").notNull().default("active"),
    reviewLabels: jsonb("review_labels").$type<
      Array<{
        label: string;
        checkedBy: string;
        checkedAt: string;
        notes?: string;
      }>
    >().default([]),
    moderationState: text("moderation_state").notNull().default("ok"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("campaigns_organizer_slug_idx").on(t.organizerId, t.slug),
    index("campaigns_category_idx").on(t.category),
  ],
);

export const campaignUpdates = pgTable(
  "campaign_updates",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id),
    title: text("title").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("campaign_updates_campaign_idx").on(t.campaignId)],
);

export const campaignPaymentHistory = pgTable(
  "campaign_payment_history",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    changedById: text("changed_by_id")
      .notNull()
      .references(() => user.id),
    previousUrl: text("previous_url"),
    newUrl: text("new_url").notNull(),
    previousDomain: text("previous_domain"),
    newDomain: text("new_domain").notNull(),
    /** Requires stronger auth — recorded for audit */
    authMethod: text("auth_method").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("campaign_payment_hist_idx").on(t.campaignId)],
);

/** Sensitive review docs — restricted access, separate from public campaign content */
export const campaignReviewDocuments = pgTable(
  "campaign_review_documents",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    uploadedById: text("uploaded_by_id")
      .notNull()
      .references(() => user.id),
    storageKey: text("storage_key").notNull(),
    filename: text("filename").notNull(),
    mimeType: text("mime_type").notNull(),
    /** Retention policy marker (days); default 365 */
    retainUntil: timestamp("retain_until", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("campaign_review_docs_idx").on(t.campaignId)],
);

export const pdfDocuments = pgTable(
  "pdf_documents",
  {
    id: text("id").primaryKey(),
    uploaderId: text("uploader_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    /** Original author/org — may be "unknown" */
    authorName: text("author_name").notNull().default("unknown"),
    description: text("description").default(""),
    language: text("language").notNull().default("en"),
    subjects: jsonb("subjects").$type<string[]>().default([]),
    publicationYear: integer("publication_year"),
    edition: text("edition"),
    sourceInfo: text("source_info"),
    rightsInfo: text("rights_info"),
    coverImageUrl: text("cover_image_url"),
    originalKey: text("original_key").notNull(),
    readingCopyKey: text("reading_copy_key"),
    sha256: text("sha256").notNull(),
    byteSize: integer("byte_size").notNull(),
    pageCount: integer("page_count"),
    /** true when OCR/full-text unavailable */
    isScanned: boolean("is_scanned").notNull().default(false),
    extractableText: text("extractable_text"),
    /** quarantine | scanning | processing | ready | rejected */
    processingState: text("processing_state").notNull().default("quarantine"),
    processingError: text("processing_error"),
    audience: text("audience").notNull().default("public"),
    moderationState: text("moderation_state").notNull().default("ok"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("pdf_sha_idx").on(t.sha256),
    index("pdf_created_idx").on(t.createdAt),
  ],
);

export const pdfDiscussions = pgTable(
  "pdf_discussions",
  {
    id: text("id").primaryKey(),
    pdfId: text("pdf_id")
      .notNull()
      .references(() => pdfDocuments.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    text: text("text").notNull(),
    pageReference: integer("page_reference"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pdf_discussions_pdf_idx").on(t.pdfId)],
);

export const pdfCollections = pgTable(
  "pdf_collections",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").default(""),
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pdf_collections_owner_idx").on(t.ownerId)],
);

export const pdfCollectionItems = pgTable(
  "pdf_collection_items",
  {
    collectionId: text("collection_id")
      .notNull()
      .references(() => pdfCollections.id, { onDelete: "cascade" }),
    pdfId: text("pdf_id")
      .notNull()
      .references(() => pdfDocuments.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("pdf_collection_item_uniq").on(t.collectionId, t.pdfId)],
);

export const readingLists = pgTable(
  "reading_lists",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    pdfId: text("pdf_id").references(() => pdfDocuments.id, { onDelete: "cascade" }),
    articleId: text("article_id").references(() => articles.id, { onDelete: "cascade" }),
    offlineSaved: boolean("offline_saved").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reading_lists_user_idx").on(t.userId)],
);
