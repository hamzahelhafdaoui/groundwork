import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().default("Groundwork"),
  NEXT_PUBLIC_APP_TAGLINE: z
    .string()
    .default("Organize. Learn. Support one another."),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3847"),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default("redis://127.0.0.1:6379"),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  S3_ENDPOINT: z.string().optional().default(""),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default("groundwork"),
  S3_ACCESS_KEY_ID: z.string().optional().default(""),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(""),
  S3_PUBLIC_BASE_URL: z.string().optional().default(""),
  MEDIA_ORIGIN_URL: z.string().default("http://localhost:3847"),
  POST_CHAR_LIMIT: z.coerce.number().int().positive().default(280),
  POST_MAX_IMAGES: z.coerce.number().int().positive().default(4),
  POST_MAX_IMAGE_BYTES: z.coerce.number().int().positive().default(5_242_880),
  RANKING_POLICY_VERSION: z.string().default("v1.0.0"),
  MUTUAL_AID_DISCOVER_SHARE: z.coerce.number().min(0).max(1).default(0.2),
  LIVEKIT_URL: z.string().optional().default(""),
  LIVEKIT_API_KEY: z.string().optional().default(""),
  LIVEKIT_API_SECRET: z.string().optional().default(""),
  LIVEKIT_REQUIRE_E2EE_FOR_PRIVATE: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  MATRIX_HOMESERVER_URL: z.string().optional().default(""),
  MATRIX_SERVER_NAME: z.string().optional().default(""),
  MATRIX_ADMIN_TOKEN: z.string().optional().default(""),
  WORKER_CONCURRENCY: z.coerce.number().int().positive().default(2),
  PDF_MAX_BYTES: z.coerce.number().int().positive().default(26_214_400),
  VIDEO_MAX_BYTES: z.coerce.number().int().positive().default(524_288_000),
  SEED_DEMO_DATA: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type AppEnv = z.infer<typeof envSchema>;

let cached: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export function isLiveKitConfigured(): boolean {
  const e = getEnv();
  return Boolean(e.LIVEKIT_URL && e.LIVEKIT_API_KEY && e.LIVEKIT_API_SECRET);
}

export function isMatrixConfigured(): boolean {
  const e = getEnv();
  return Boolean(e.MATRIX_HOMESERVER_URL && e.MATRIX_SERVER_NAME);
}

export function isS3Configured(): boolean {
  const e = getEnv();
  return Boolean(e.S3_ENDPOINT && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY);
}
