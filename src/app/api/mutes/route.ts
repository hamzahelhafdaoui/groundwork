import { NextResponse } from "next/server";
import { and, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import { mutes } from "@/lib/db/schema";

export async function GET() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const rows = await db
    .select()
    .from(mutes)
    .where(
      and(eq(mutes.muterId, session.user.id), isNotNull(mutes.keyword)),
    );
  return NextResponse.json({
    keywords: rows
      .map((r) => ({ id: r.id, keyword: r.keyword }))
      .filter((r) => r.keyword),
  });
}

const addSchema = z.object({
  keyword: z.string().trim().min(2).max(64),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = addSchema.parse(await req.json());
  const keyword = body.keyword.toLowerCase();
  const id = newId("mute");
  await db.insert(mutes).values({
    id,
    muterId: session.user.id,
    keyword,
  });
  return NextResponse.json({ id, keyword }, { status: 201 });
}

const delSchema = z.object({
  id: z.string(),
});

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = delSchema.parse(await req.json());
  await db
    .delete(mutes)
    .where(and(eq(mutes.id, body.id), eq(mutes.muterId, session.user.id)));
  return NextResponse.json({ ok: true });
}
