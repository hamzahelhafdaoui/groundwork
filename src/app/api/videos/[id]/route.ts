import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getVideo } from "@/lib/modules/videos";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  const { id } = await ctx.params;
  const video = await getVideo(id, session?.user?.id ?? null);
  if (!video) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ video });
}
