import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getCampaign } from "@/lib/modules/campaigns";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  const { id } = await ctx.params;
  const campaign = await getCampaign(id, session?.user?.id ?? null);
  if (!campaign) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ campaign });
}
