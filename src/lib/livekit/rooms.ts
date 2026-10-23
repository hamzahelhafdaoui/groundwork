import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { eq } from "drizzle-orm";
import { getEnv, isLiveKitConfigured } from "@/lib/config/env";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import {
  trainingParticipants,
  trainingRooms,
} from "@/lib/db/schema";

export type LiveKitStatus =
  | { available: true; url: string }
  | { available: false; reason: string; guidance: string };

export function getLiveKitStatus(): LiveKitStatus {
  if (!isLiveKitConfigured()) {
    return {
      available: false,
      reason: "livekit_not_configured",
      guidance:
        "Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET. LiveKit encrypts media in transit; signaling remains server-readable. Private E2EE rooms require separate key distribution — Groundwork will refuse encrypted private connections rather than silently downgrade.",
    };
  }
  return { available: true, url: getEnv().LIVEKIT_URL! };
}

export async function createTrainingRoom(input: {
  hostId: string;
  title: string;
  description?: string;
  subjects?: string[];
  visibility: "public" | "private";
  scheduledAt?: Date | null;
  startNow?: boolean;
}) {
  const id = newId("room");
  const e2eeRequired = input.visibility === "private";
  const status = input.startNow ? "live" : "scheduled";

  await db.insert(trainingRooms).values({
    id,
    hostId: input.hostId,
    title: input.title,
    description: input.description ?? "",
    subjects: input.subjects ?? [],
    visibility: input.visibility,
    status,
    scheduledAt: input.scheduledAt ?? null,
    startedAt: input.startNow ? new Date() : null,
    livekitRoomName: `training_${id}`,
    e2eeRequired,
    recordingEnabled: false,
  });

  await db.insert(trainingParticipants).values({
    id: newId("tpart"),
    roomId: id,
    userId: input.hostId,
    role: "host",
    speakState: "speaking",
  });

  return getTrainingRoom(id, input.hostId);
}

export async function getTrainingRoom(id: string, viewerId: string | null) {
  const room = await db.query.trainingRooms.findFirst({
    where: eq(trainingRooms.id, id),
  });
  if (!room) return null;

  if (room.visibility === "private") {
    if (!viewerId) return null;
    const part = await db.query.trainingParticipants.findFirst({
      where: eq(trainingParticipants.roomId, id),
    });
    // Private attendance lists are not public; membership check
    const membership = await db
      .select()
      .from(trainingParticipants)
      .where(eq(trainingParticipants.roomId, id));
    const isMember = membership.some((m) => m.userId === viewerId);
    if (!isMember && room.hostId !== viewerId) return null;
    void part;
  }

  const livekit = getLiveKitStatus();

  return {
    ...room,
    livekit,
    securityNotices: {
      publicRooms:
        "Public rooms are not confidential simply because media transport uses encryption.",
      privateE2ee:
        "Private E2EE rooms distribute keys through an authenticated encrypted channel. The operator must not hold decryption keys. If E2EE is unavailable on a device, the connection is refused — never silently downgraded.",
      recording:
        "Recording is disabled by default. Public recordings require clear notice and explicit host action. Server-side recording/transcription is disabled for private encrypted rooms in the initial release.",
      signaling:
        "LiveKit signaling remains server-readable even when media/data E2EE is enabled.",
    },
  };
}

export async function issueLiveKitToken(input: {
  roomId: string;
  userId: string;
  displayName: string;
  e2eeKeyPresent: boolean;
}) {
  const status = getLiveKitStatus();
  if (!status.available) {
    return { ok: false as const, error: status };
  }

  const room = await db.query.trainingRooms.findFirst({
    where: eq(trainingRooms.id, input.roomId),
  });
  if (!room) return { ok: false as const, error: { reason: "not_found" } };

  if (room.e2eeRequired && !input.e2eeKeyPresent) {
    return {
      ok: false as const,
      error: {
        reason: "e2ee_required",
        message:
          "This private room requires end-to-end encryption. Encryption keys are missing or failed on this device. Connection refused — Groundwork will not silently downgrade to an unencrypted session.",
      },
    };
  }

  const env = getEnv();
  const at = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
    identity: input.userId,
    name: input.displayName,
  });
  at.addGrant({
    roomJoin: true,
    room: room.livekitRoomName ?? `training_${room.id}`,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await at.toJwt();
  return {
    ok: true as const,
    token,
    url: status.url,
    roomName: room.livekitRoomName,
    e2eeRequired: room.e2eeRequired,
  };
}

export async function listTrainingRooms(limit = 20) {
  const { desc } = await import("drizzle-orm");
  return db
    .select()
    .from(trainingRooms)
    .where(eq(trainingRooms.visibility, "public"))
    .orderBy(desc(trainingRooms.createdAt))
    .limit(limit);
}

export function getRoomService(): RoomServiceClient | null {
  const status = getLiveKitStatus();
  if (!status.available) return null;
  const env = getEnv();
  return new RoomServiceClient(
    env.LIVEKIT_URL!,
    env.LIVEKIT_API_KEY!,
    env.LIVEKIT_API_SECRET!,
  );
}
