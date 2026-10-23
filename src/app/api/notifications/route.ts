import { NextResponse } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { notifications, user } from "@/lib/db/schema";

export async function GET() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, session.user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  const items = [];
  for (const n of rows) {
    let actor = null;
    if (n.actorId) {
      const a = await db.query.user.findFirst({
        where: eq(user.id, n.actorId),
      });
      if (a) {
        actor = { id: a.id, handle: a.handle, name: a.name, image: a.image };
      }
    }
    items.push({ ...n, actor });
  }

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as { markAllRead?: boolean };
  if (body.markAllRead) {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.userId, session.user.id),
          isNull(notifications.readAt),
        ),
      );
  }
  return NextResponse.json({ ok: true });
}
