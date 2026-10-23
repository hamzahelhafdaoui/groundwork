import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { sql } from "drizzle-orm";
import { getLiveKitStatus } from "@/lib/livekit/rooms";
import { getMessagingStatus } from "@/lib/messaging/matrix";

export async function GET() {
  let database = false;
  try {
    await db.execute(sql`select 1`);
    database = true;
  } catch {
    database = false;
  }

  return NextResponse.json({
    ok: database,
    app: process.env.NEXT_PUBLIC_APP_NAME ?? "Groundwork",
    database,
    livekit: getLiveKitStatus(),
    messaging: getMessagingStatus(),
    rankingPolicy: process.env.RANKING_POLICY_VERSION ?? "v1.0.0",
  });
}
