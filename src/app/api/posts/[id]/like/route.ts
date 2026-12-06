import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { toggleLike } from "@/lib/modules/posts";

const bodySchema = z
  .object({
    liked: z.boolean().optional(),
  })
  .optional();

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const body = bodySchema.parse(await req.json().catch(() => ({})));
  try {
    const result = await toggleLike(session.user.id, id, body?.liked);
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
