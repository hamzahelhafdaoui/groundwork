import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import {
  getOrCreateMessagingProfile,
  markMessagingDeviceProvisioned,
  MESSAGING_SECURITY_NOTICES,
} from "@/lib/messaging/matrix";
import { provisionMatrixSession } from "@/lib/messaging/provision";

/**
 * Issues a Matrix device session for the signed-in Groundwork user.
 * Access tokens are returned to the browser only — never written to app DB/logs.
 */
export async function POST() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { status, profile } = await getOrCreateMessagingProfile(session.user.id);
  if (!status.available) {
    return NextResponse.json(
      { status, profile, notices: MESSAGING_SECURITY_NOTICES },
      { status: 503 },
    );
  }

  const provisioned = await provisionMatrixSession({
    groundworkUserId: session.user.id,
    displayName: session.user.name || session.user.handle || undefined,
  });

  if (!provisioned.session) {
    return NextResponse.json(
      {
        status,
        profile,
        error: provisioned.error ?? "Unable to provision Matrix DM session",
        notices: MESSAGING_SECURITY_NOTICES,
      },
      { status: 503 },
    );
  }

  // Update matrix user id if admin/localpart differs from placeholder.
  if (profile && provisioned.matrixUserId && profile.matrixUserId !== provisioned.matrixUserId) {
    const { db } = await import("@/lib/db/client");
    const { messagingProfiles } = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");
    await db
      .update(messagingProfiles)
      .set({ matrixUserId: provisioned.matrixUserId, updatedAt: new Date() })
      .where(eq(messagingProfiles.userId, session.user.id));
  }

  await markMessagingDeviceProvisioned(session.user.id);

  return NextResponse.json({
    status,
    profile: {
      ...profile,
      matrixUserId: provisioned.session.userId,
      deviceProvisioned: true,
    },
    session: provisioned.session,
    notices: MESSAGING_SECURITY_NOTICES,
  });
}
