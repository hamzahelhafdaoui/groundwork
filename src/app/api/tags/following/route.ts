import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import {
  followTag,
  listFollowedTags,
  unfollowTag,
} from "@/lib/modules/tag-followings";

export async function GET() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const tags = await listFollowedTags(session.user.id);
  return NextResponse.json({ tags });
}

const schema = z.object({
  tag: z.string().min(1).max(64),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = schema.parse(await req.json());
  try {
    const result = await followTag(session.user.id, body.tag);
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const tag = url.searchParams.get("tag");
  if (!tag) return NextResponse.json({ error: "tag_required" }, { status: 400 });
  await unfollowTag(session.user.id, tag);
  return NextResponse.json({ ok: true });
}
