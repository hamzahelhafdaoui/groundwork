import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getFeed } from "@/lib/modules/feed";

export async function GET(req: Request) {
  const session = await getSession();
  const url = new URL(req.url);
  const mode = (url.searchParams.get("mode") ?? "following") as
    | "following"
    | "discover"
    | "mutual_aid"
    | "tags";
  const cursor = url.searchParams.get("cursor");

  if ((mode === "following" || mode === "tags") && !session?.user) {
    return NextResponse.json({ error: "auth_required" }, { status: 401 });
  }

  const feed = await getFeed(session?.user?.id ?? null, mode, cursor);
  return NextResponse.json(feed);
}
