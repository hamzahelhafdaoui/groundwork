import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { sql } from "drizzle-orm";
import { getLiveKitStatus } from "@/lib/livekit/rooms";
import { getMessagingStatus } from "@/lib/messaging/matrix";

export const dynamic = "force-dynamic";

export async function GET() {
  let database = false;
  try {
    await db.execute(sql`select 1`);
    database = true;
  } catch {
    database = false;
  }

  const blob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  const redis = Boolean(
    (process.env.UPSTASH_REDIS_REST_URL &&
      process.env.UPSTASH_REDIS_REST_TOKEN) ||
      (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN),
  );

  return NextResponse.json({
    ok: database,
    app: process.env.NEXT_PUBLIC_APP_NAME ?? "Groundwork",
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev",
    launch: process.env.NEXT_PUBLIC_LAUNCH_MODE === "true",
    database,
    storage: blob ? "vercel_blob" : "ephemeral_or_local",
    rateLimit: redis ? "upstash" : "postgres",
    livekit: getLiveKitStatus(),
    messaging: getMessagingStatus(),
    rankingPolicy: process.env.RANKING_POLICY_VERSION ?? "v1.0.0",
  });
}
