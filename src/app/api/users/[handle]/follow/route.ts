import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { user } from "@/lib/db/schema";
import { followUser, unfollowUser } from "@/lib/modules/follows";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ handle: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { handle } = await ctx.params;
  const target = await db.query.user.findFirst({
    where: eq(user.handle, handle.toLowerCase()),
  });
  if (!target) return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    const result = await followUser(session.user.id, target.id);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ handle: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { handle } = await ctx.params;
  const target = await db.query.user.findFirst({
    where: eq(user.handle, handle.toLowerCase()),
  });
  if (!target) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await unfollowUser(session.user.id, target.id);
  return NextResponse.json({ ok: true });
}
