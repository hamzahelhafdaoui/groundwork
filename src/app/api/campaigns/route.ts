import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { createCampaign, listCampaigns } from "@/lib/modules/campaigns";

const createSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(10000),
  beneficiaryDescription: z.string().optional(),
  category: z.enum([
    "emergency",
    "recurring",
    "food",
    "housing",
    "medical",
    "education",
    "disaster",
    "infrastructure",
    "other",
  ]),
  locationLabel: z.string().optional(),
  currency: z.string().default("USD"),
  goalAmountCents: z.number().int().positive().nullable().optional(),
  donationUrl: z.string().url().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  audience: z.string().optional(),
});

export async function GET() {
  const items = await listCampaigns();
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = createSchema.parse(await req.json());
  try {
    const campaign = await createCampaign({
      organizerId: session.user.id,
      title: body.title,
      description: body.description,
      beneficiaryDescription: body.beneficiaryDescription,
      category: body.category,
      locationLabel: body.locationLabel,
      currency: body.currency,
      goalAmountCents: body.goalAmountCents,
      donationUrl: body.donationUrl,
      endsAt: body.endsAt ? new Date(body.endsAt) : null,
      audience: body.audience,
    });
    return NextResponse.json({ campaign }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
