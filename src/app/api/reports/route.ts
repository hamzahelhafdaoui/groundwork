import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import { reports } from "@/lib/db/schema";

const schema = z.object({
  targetType: z.enum([
    "post",
    "account",
    "article",
    "video",
    "campaign",
    "training_room",
    "pdf",
    "message",
  ]),
  targetId: z.string(),
  reasonCode: z.enum([
    "harassment",
    "doxxing",
    "impersonation",
    "threats",
    "exploitation",
    "spam",
    "fraud",
    "misleading_payment",
    "fabricated_endorsement",
    "coordinated_fake_engagement",
    "rights_complaint",
    "malicious_file",
    "exposed_personal_info",
    "other",
  ]),
  details: z.string().max(5000).optional(),
  /** Message reports only — explicit disclosure of decrypted content */
  disclosedContent: z.string().max(20000).optional(),
  disclosureAcknowledged: z.boolean().optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = schema.parse(await req.json());

  if (body.targetType === "message") {
    if (!body.disclosureAcknowledged || !body.disclosedContent) {
      return NextResponse.json(
        {
          error: "disclosure_required",
          message:
            "Before submitting a message report, you must acknowledge that you are disclosing selected decrypted content to moderators. There is no invisible moderator decryption.",
        },
        { status: 400 },
      );
    }
  }

  const id = newId("rpt");
  await db.insert(reports).values({
    id,
    reporterId: session.user.id,
    targetType: body.targetType,
    targetId: body.targetId,
    reasonCode: body.reasonCode,
    details: body.details,
    disclosedContent:
      body.targetType === "message" ? body.disclosedContent : null,
    disclosureAcknowledged: Boolean(body.disclosureAcknowledged),
    status: "pending",
    findingState: "allegation",
  });

  return NextResponse.json({
    id,
    notice:
      "Report volume alone does not trigger an automatic fraud label. Pending allegations are distinct from established findings.",
  }, { status: 201 });
}
