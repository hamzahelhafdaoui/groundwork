import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getArticle } from "@/lib/modules/articles";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  const { id } = await ctx.params;
  const article = await getArticle(id, session?.user?.id ?? null);
  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ article });
}
