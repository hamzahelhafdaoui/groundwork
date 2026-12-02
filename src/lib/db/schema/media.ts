import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Durable object index for Vercel Blob / S3 keys */
export const mediaObjects = pgTable("media_objects", {
  key: text("key").primaryKey(),
  url: text("url").notNull(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size").notNull().default(0),
  /** public | private */
  access: text("access").notNull().default("public"),
  /** blob | s3 | local */
  storage: text("storage").notNull().default("blob"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
