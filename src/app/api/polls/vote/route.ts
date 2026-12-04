import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { voteOnPoll } from "@/lib/modules/polls";

const schema = z.object({
  pollId: z.string(),
  answerId: z.string(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = schema.parse(await req.json());
  try {
    const poll = await voteOnPoll(
      session.user.id,
      body.pollId,
      body.answerId,
    );
    return NextResponse.json({ poll });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
