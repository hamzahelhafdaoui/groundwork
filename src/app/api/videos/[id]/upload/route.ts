import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { saveVideoChunk } from "@/lib/modules/videos";

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const max = Number(process.env.VIDEO_MAX_BYTES ?? 524_288_000);
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > max) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }
  const progress = Number(req.headers.get("x-upload-progress") ?? "100");
  const final = req.headers.get("x-upload-final") !== "false";
  const mimeType = req.headers.get("content-type") ?? "video/mp4";

  try {
    const video = await saveVideoChunk({
      videoId: id,
      authorId: session.user.id,
      data: buf,
      mimeType,
      progress,
      final,
    });
    return NextResponse.json({ video });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
