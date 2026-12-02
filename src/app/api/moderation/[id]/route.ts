import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import {
  moderationActions,
  posts,
  reports,
  user,
} from "@/lib/db/schema";

const schema = z.object({
  action: z.enum(["dismiss", "hold", "remove"]),
  notes: z.string().max(2000).optional(),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const me = await db.query.user.findFirst({
    where: eq(user.id, session.user.id),
  });
  if (!me?.isModerator && !me?.isAdmin) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = schema.parse(await req.json());
  const report = await db.query.reports.findFirst({
    where: eq(reports.id, id),
  });
  if (!report) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const actionId = newId("mact");
  await db.insert(moderationActions).values({
    id: actionId,
    reportId: report.id,
    moderatorId: session.user.id,
    targetType: report.targetType,
    targetId: report.targetId,
    action: body.action,
    reasonCode: report.reasonCode,
    notes: body.notes,
    affectsRanking: body.action === "remove",
  });

  if (body.action === "dismiss") {
    await db
      .update(reports)
      .set({ status: "dismissed", updatedAt: new Date() })
      .where(eq(reports.id, id));
  } else if (body.action === "hold" || body.action === "remove") {
    await db
      .update(reports)
      .set({
        status: "actioned",
        findingState: body.action === "remove" ? "established" : "allegation",
        updatedAt: new Date(),
      })
      .where(eq(reports.id, id));

    if (report.targetType === "post") {
      await db
        .update(posts)
        .set({
          moderationState: body.action === "remove" ? "removed" : "held",
        })
        .where(eq(posts.id, report.targetId));
    }
  }

  return NextResponse.json({
    ok: true,
    actionId,
    notice:
      "Actions are logged with reason codes. Ranking is only affected when explicitly recorded.",
  });
}
