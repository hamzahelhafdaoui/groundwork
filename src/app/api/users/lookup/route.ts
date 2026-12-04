import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { user } from "@/lib/db/schema";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const handle = new URL(req.url).searchParams.get("handle")?.trim().toLowerCase();
  if (!handle) {
    return NextResponse.json({ error: "handle_required" }, { status: 400 });
  }
  const row = await db.query.user.findFirst({
    where: eq(user.handle, handle),
  });
  if (!row || row.deletedAt) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({
    id: row.id,
    handle: row.handle,
    name: row.name,
    image: row.image,
  });
}
