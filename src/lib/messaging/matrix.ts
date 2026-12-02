import { isMatrixConfigured, getEnv } from "@/lib/config/env";
import { db } from "@/lib/db/client";
import { messagingProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { intendedMatrixUserId } from "@/lib/messaging/provision";

/**
 * Encrypted DMs via Matrix (matrix-js-sdk + Rust crypto on the client).
 *
 * Server responsibilities:
 * - Provision Matrix accounts linked to Groundwork user ids
 * - Store ONLY messaging profile metadata (matrix user id, device flags)
 * - NEVER copy plaintext messages into the application DB, logs, search,
 *   analytics, notification payloads, or support dashboards
 *
 * Client responsibilities:
 * - E2EE ratchet / Olm-Megolm via maintained SDK crypto
 * - Device verification, key backup, recovery
 * - Encrypt attachments before upload (Matrix encrypted attachment format)
 * - Local search over decrypted content only
 *
 * When MATRIX_* env vars are unset, APIs return an honest unavailable state.
 */

export type MessagingStatus =
  | { available: true; homeserver: string; serverName: string }
  | {
      available: false;
      reason: string;
      guidance: string;
    };

export function getMessagingStatus(): MessagingStatus {
  if (!isMatrixConfigured()) {
    return {
      available: false,
      reason: "matrix_not_configured",
      guidance:
        "Set MATRIX_HOMESERVER_URL and MATRIX_SERVER_NAME to enable end-to-end encrypted messaging. Groundwork does not invent a custom ratchet or store plaintext DMs.",
    };
  }
  const e = getEnv();
  return {
    available: true,
    homeserver: e.MATRIX_HOMESERVER_URL!,
    serverName: e.MATRIX_SERVER_NAME!,
  };
}

export async function getOrCreateMessagingProfile(userId: string) {
  const status = getMessagingStatus();
  if (!status.available) {
    return { status, profile: null };
  }

  let profile = await db.query.messagingProfiles.findFirst({
    where: eq(messagingProfiles.userId, userId),
  });

  if (!profile) {
    const matrixUserId = intendedMatrixUserId(userId, status.serverName);
    await db.insert(messagingProfiles).values({
      userId,
      matrixUserId,
      deviceProvisioned: false,
      keyBackupEnabled: false,
    });
    profile = await db.query.messagingProfiles.findFirst({
      where: eq(messagingProfiles.userId, userId),
    });
  }

  return { status, profile };
}

export async function markMessagingDeviceProvisioned(
  userId: string,
  opts?: { keyBackupEnabled?: boolean },
) {
  await db
    .update(messagingProfiles)
    .set({
      deviceProvisioned: true,
      keyBackupEnabled: opts?.keyBackupEnabled ?? false,
      updatedAt: new Date(),
    })
    .where(eq(messagingProfiles.userId, userId));
}

export async function lookupMatrixUserByHandle(handle: string) {
  const cleaned = handle.trim().replace(/^@/, "").toLowerCase();
  if (!cleaned) return null;

  const { user } = await import("@/lib/db/schema");
  const found = await db
    .select({
      userId: user.id,
      handle: user.handle,
      name: user.name,
      matrixUserId: messagingProfiles.matrixUserId,
    })
    .from(user)
    .leftJoin(messagingProfiles, eq(messagingProfiles.userId, user.id))
    .where(eq(user.handle, cleaned))
    .limit(1);

  const hit = found[0];
  if (!hit) return null;

  const status = getMessagingStatus();
  const matrixUserId =
    hit.matrixUserId ||
    (status.available ? intendedMatrixUserId(hit.userId, status.serverName) : null);

  return {
    userId: hit.userId,
    handle: hit.handle,
    name: hit.name,
    matrixUserId,
  };
}

export const MESSAGING_SECURITY_NOTICES = {
  residualRisks: [
    "Recipients can copy or screenshot decrypted content on their devices.",
    "Compromised devices or malicious clients can expose keys and plaintext.",
    "Homeserver operators can see metadata (who messaged whom, when, room membership) even when content is E2EE.",
    "Deleting or expiring a message cannot erase copies already made by another participant.",
    "Account password recovery does not automatically restore lost message encryption keys.",
  ],
  pushDefault:
    "Push notifications are generic by default and do not include message bodies.",
  reporting:
    "Reporting a message requires you to explicitly disclose selected decrypted content to moderators. There is no invisible moderator decryption capability.",
} as const;
