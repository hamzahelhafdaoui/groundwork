import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import {
  campaignPaymentHistory,
  campaignUpdates,
  campaigns,
  user,
} from "@/lib/db/schema";

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "campaign"
  );
}

function domainFromUrl(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    throw new Error("INVALID_DONATION_URL");
  }
}

export async function createCampaign(input: {
  organizerId: string;
  title: string;
  description: string;
  beneficiaryDescription?: string;
  category: string;
  locationLabel?: string;
  currency?: string;
  goalAmountCents?: number | null;
  donationUrl?: string | null;
  endsAt?: Date | null;
  audience?: string;
}) {
  const id = newId("camp");
  const slug = `${slugify(input.title)}-${id.slice(-6)}`;
  const donationUrl = input.donationUrl ?? null;
  const donationDomain = donationUrl ? domainFromUrl(donationUrl) : null;

  await db.insert(campaigns).values({
    id,
    organizerId: input.organizerId,
    title: input.title,
    slug,
    description: input.description,
    beneficiaryDescription: input.beneficiaryDescription,
    category: input.category,
    locationLabel: input.locationLabel,
    currency: input.currency ?? "USD",
    goalAmountCents: input.goalAmountCents ?? null,
    totalSource: "unavailable",
    donationUrl,
    donationDomain,
    endsAt: input.endsAt ?? null,
    audience: input.audience ?? "public",
    reviewLabels: [],
  });

  return getCampaign(id, input.organizerId);
}

export async function getCampaign(id: string, viewerId: string | null) {
  const c = await db.query.campaigns.findFirst({
    where: and(eq(campaigns.id, id), isNull(campaigns.deletedAt)),
  });
  if (!c) return null;
  if (c.audience !== "public" && c.organizerId !== viewerId) return null;

  const organizer = await db.query.user.findFirst({
    where: eq(user.id, c.organizerId),
  });

  const updates = await db
    .select()
    .from(campaignUpdates)
    .where(eq(campaignUpdates.campaignId, id))
    .orderBy(desc(campaignUpdates.createdAt))
    .limit(50);

  return {
    ...c,
    organizer: organizer
      ? {
          id: organizer.id,
          handle: organizer.handle,
          name: organizer.name,
          image: organizer.image,
        }
      : null,
    updates,
    /** Never treat donation-link clicks as completed donations */
    fundraisingDisclaimer:
      "Totals show confirmed payment-provider amounts, organizer-reported amounts, or unavailable. Clicking a donation link is not counted as a donation.",
  };
}

export async function listCampaigns(limit = 20) {
  const rows = await db
    .select()
    .from(campaigns)
    .where(
      and(
        eq(campaigns.audience, "public"),
        eq(campaigns.status, "active"),
        eq(campaigns.moderationState, "ok"),
        isNull(campaigns.deletedAt),
      ),
    )
    .orderBy(desc(campaigns.updatedAt))
    .limit(limit);

  const items = [];
  for (const c of rows) {
    const full = await getCampaign(c.id, null);
    if (full) items.push(full);
  }
  return items;
}

export async function addCampaignUpdate(input: {
  campaignId: string;
  authorId: string;
  title: string;
  body: string;
}) {
  const c = await db.query.campaigns.findFirst({
    where: eq(campaigns.id, input.campaignId),
  });
  if (!c || c.organizerId !== input.authorId) throw new Error("FORBIDDEN");

  const id = newId("cupd");
  await db.insert(campaignUpdates).values({
    id,
    campaignId: input.campaignId,
    authorId: input.authorId,
    title: input.title,
    body: input.body,
  });
  await db
    .update(campaigns)
    .set({ updatedAt: new Date() })
    .where(eq(campaigns.id, input.campaignId));
  return id;
}

/**
 * Payment destination changes require stronger authentication.
 * authMethod must be 'password_reauth' | 'passkey' | 'mfa'.
 */
export async function updateDonationDestination(input: {
  campaignId: string;
  organizerId: string;
  newUrl: string;
  authMethod: "password_reauth" | "passkey" | "mfa";
}) {
  const c = await db.query.campaigns.findFirst({
    where: eq(campaigns.id, input.campaignId),
  });
  if (!c || c.organizerId !== input.organizerId) throw new Error("FORBIDDEN");

  const newDomain = domainFromUrl(input.newUrl);
  await db.insert(campaignPaymentHistory).values({
    id: newId("cpay"),
    campaignId: c.id,
    changedById: input.organizerId,
    previousUrl: c.donationUrl,
    newUrl: input.newUrl,
    previousDomain: c.donationDomain,
    newDomain,
    authMethod: input.authMethod,
  });

  await db
    .update(campaigns)
    .set({
      donationUrl: input.newUrl,
      donationDomain: newDomain,
      updatedAt: new Date(),
    })
    .where(eq(campaigns.id, c.id));

  return { ok: true, donationDomain: newDomain };
}

export async function setOrganizerReportedTotal(input: {
  campaignId: string;
  organizerId: string;
  amountCents: number;
}) {
  const c = await db.query.campaigns.findFirst({
    where: eq(campaigns.id, input.campaignId),
  });
  if (!c || c.organizerId !== input.organizerId) throw new Error("FORBIDDEN");

  await db
    .update(campaigns)
    .set({
      reportedTotalCents: input.amountCents,
      totalSource: "organizer_reported",
      totalsUpdatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(campaigns.id, c.id));

  return getCampaign(c.id, input.organizerId);
}
