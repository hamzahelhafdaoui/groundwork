import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { user } from "@/lib/db/schema";
import { blockUser } from "@/lib/modules/follows";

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
    await blockUser(session.user.id, target.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
