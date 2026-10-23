import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import { discoverSettings, recommendationFeedback } from "@/lib/db/schema";
import { RANKING_POLICY, explainWhy } from "@/lib/ranking/policy";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = z
    .object({
      entityType: z.string(),
      entityId: z.string(),
      action: z.enum(["show_less", "not_interested", "why"]),
      reason: z.string().optional(),
      authorId: z.string().optional(),
      isCampaignRelated: z.boolean().optional(),
    })
    .parse(await req.json());

  if (body.action === "why") {
    return NextResponse.json({
      explanation: explainWhy(
        {
          id: body.entityId,
          type: body.entityType as "post",
          authorId: body.authorId ?? "unknown",
          createdAt: new Date(),
          topics: [],
          isCampaignRelated: Boolean(body.isCampaignRelated),
          isUnderexposedAuthor: false,
          urgencyScore: 0,
          moderationState: "ok",
          explanationKeys: [],
        },
        body.isCampaignRelated
          ? ["freshness", "declared_urgency"]
          : ["freshness", "topic_interest"],
      ),
      policyVersion: RANKING_POLICY.version,
      excludedSignals: RANKING_POLICY.excludedSignals,
      note: "Explanations never reveal confidential reports or anti-abuse secrets.",
    });
  }

  await db.insert(recommendationFeedback).values({
    id: newId("rfb"),
    userId: session.user.id,
    entityType: body.entityType,
    entityId: body.entityId,
    action: body.action,
    reason: body.reason,
  });

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = z
    .object({
      mutualAidShare: z.number().int().min(0).max(100).optional(),
      enableDiscover: z.boolean().optional(),
      reset: z.boolean().optional(),
    })
    .parse(await req.json());

  if (body.reset) {
    await db
      .insert(discoverSettings)
      .values({
        userId: session.user.id,
        mutualAidShare: 20,
        enableDiscover: true,
      })
      .onConflictDoUpdate({
        target: discoverSettings.userId,
        set: {
          mutualAidShare: 20,
          enableDiscover: true,
          updatedAt: new Date(),
        },
      });
    return NextResponse.json({ ok: true, reset: true });
  }

  const existing = await db.query.discoverSettings.findFirst({
    where: eq(discoverSettings.userId, session.user.id),
  });

  await db
    .insert(discoverSettings)
    .values({
      userId: session.user.id,
      mutualAidShare: body.mutualAidShare ?? existing?.mutualAidShare ?? 20,
      enableDiscover: body.enableDiscover ?? existing?.enableDiscover ?? true,
    })
    .onConflictDoUpdate({
      target: discoverSettings.userId,
      set: {
        mutualAidShare: body.mutualAidShare ?? existing?.mutualAidShare ?? 20,
        enableDiscover: body.enableDiscover ?? existing?.enableDiscover ?? true,
        updatedAt: new Date(),
      },
    });

  return NextResponse.json({ ok: true });
}
