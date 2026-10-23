import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { issueLiveKitToken } from "@/lib/livekit/rooms";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const body = z
    .object({ e2eeKeyPresent: z.boolean().default(false) })
    .parse(await req.json().catch(() => ({ e2eeKeyPresent: false })));

  const result = await issueLiveKitToken({
    roomId: id,
    userId: session.user.id,
    displayName: session.user.name ?? session.user.handle ?? "participant",
    e2eeKeyPresent: body.e2eeKeyPresent,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 503 });
  }
  return NextResponse.json(result);
}
