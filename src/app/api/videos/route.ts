import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { createVideoUpload, listVideos } from "@/lib/modules/videos";

const createSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  audience: z.enum(["public", "protected", "unlisted"]).default("public"),
  language: z.string().default("en"),
});

export async function GET() {
  const session = await getSession();
  const items = await listVideos(session?.user?.id ?? null);
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = createSchema.parse(await req.json());
  const id = await createVideoUpload({
    authorId: session.user.id,
    ...body,
  });
  return NextResponse.json({ id }, { status: 201 });
}
