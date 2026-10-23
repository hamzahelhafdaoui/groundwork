import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import {
  getMessagingStatus,
  getOrCreateMessagingProfile,
  MESSAGING_SECURITY_NOTICES,
} from "@/lib/messaging/matrix";

export async function GET() {
  const session = await getSession();
  const status = getMessagingStatus();
  if (!session?.user) {
    return NextResponse.json({ status, notices: MESSAGING_SECURITY_NOTICES });
  }
  const { profile } = await getOrCreateMessagingProfile(session.user.id);
  return NextResponse.json({
    status,
    profile,
    notices: MESSAGING_SECURITY_NOTICES,
  });
}
