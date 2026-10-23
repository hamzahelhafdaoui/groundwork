/**
 * Groundwork Discover ranking — deterministic policy engine (not an opaque model).
 *
 * Policy version: see RANKING_POLICY_VERSION env / getEnv().
 *
 * Principles encoded here:
 * - No paid prominence, paid verification advantages, or impression revenue share.
 * - Do not rank primarily by follower count, posting volume, outrage, argument
 *   length, watch time, or hostile quote provocation.
 * - Do not score political/moral "reputation", anonymity, poverty, or disagreement.
 * - Translate anti-abuse into specific reviewable behaviors (impersonation,
 *   fabricated endorsements, misleading payment destinations, coordinated fake
 *   engagement, substantiated fundraising fraud) — handled via moderationState,
 *   NOT via vocabulary/tone classifiers in this engine.
 * - Mutual aid: reserve ~mutualAidShare (default 20%) of Discover slots for
 *   eligible campaigns / substantive updates when inventory exists.
 * - Limit repeated exposure from the same account or campaign.
 * - Reserve slots for underexposed contributors.
 * - Never use decrypted DMs, private files, contact books, or political dossiers.
 * - Moderation penalties are applied separately from ordinary ranking.
 */

export const RANKING_POLICY = {
  version: "v1.0.0",
  name: "groundwork-discover-deterministic",
  mutualAidDefaultShare: 0.2,
  maxPostsPerAuthorPerPage: 2,
  maxCampaignRepeatsPerPage: 1,
  underexposedReserveShare: 0.15,
  freshnessHalfLifeHours: 36,
  /** Explicitly excluded signals */
  excludedSignals: [
    "paid_boost",
    "follower_count_primary",
    "posting_volume_primary",
    "outrage_score",
    "watch_time_primary",
    "hostile_quote_rate",
    "political_vocabulary",
    "emotional_tone",
    "anonymity_penalty",
    "poverty_or_aid_request_penalty",
    "decrypted_dms",
    "private_files",
    "contact_books",
    "inferred_political_dossier",
  ],
  abuseReviewSignals: [
    "impersonation",
    "fabricated_endorsements",
    "misleading_payment_destination",
    "coordinated_fake_engagement",
    "substantiated_fundraising_fraud",
  ],
} as const;

export type FeedCandidate = {
  id: string;
  type: "post" | "campaign_update" | "campaign";
  authorId: string;
  createdAt: Date;
  topics: string[];
  isCampaignRelated: boolean;
  isUnderexposedAuthor: boolean;
  urgencyScore: number; // 0–1 from organizer-declared urgency, not engagement
  moderationState: string;
  explanationKeys: string[];
};

export type DiscoverSettingsInput = {
  mutualAidShare: number; // 0–1
  interests: string[];
  showLessEntityIds: Set<string>;
  showLessAuthorIds: Set<string>;
};

function hoursSince(d: Date, now: Date): number {
  return Math.max(0, (now.getTime() - d.getTime()) / 3_600_000);
}

function freshnessScore(createdAt: Date, now: Date): number {
  const h = hoursSince(createdAt, now);
  return Math.exp(-h / RANKING_POLICY.freshnessHalfLifeHours);
}

function topicOverlap(candidateTopics: string[], interests: string[]): number {
  if (interests.length === 0) return 0.3; // mild prior without interests
  const set = new Set(interests.map((t) => t.toLowerCase()));
  let hits = 0;
  for (const t of candidateTopics) {
    if (set.has(t.toLowerCase())) hits += 1;
  }
  return Math.min(1, hits / Math.max(1, Math.min(3, interests.length)));
}

export function scoreCandidate(
  c: FeedCandidate,
  settings: DiscoverSettingsInput,
  now = new Date(),
): { score: number; reasons: string[] } {
  if (c.moderationState !== "ok") {
    return { score: -Infinity, reasons: ["moderation_hold"] };
  }
  if (settings.showLessEntityIds.has(c.id) || settings.showLessAuthorIds.has(c.authorId)) {
    return { score: -Infinity, reasons: ["user_show_less"] };
  }

  const reasons: string[] = [];
  const fresh = freshnessScore(c.createdAt, now);
  reasons.push("freshness");
  const topic = topicOverlap(c.topics, settings.interests);
  if (topic > 0.3) reasons.push("topic_interest");
  const underexposed = c.isUnderexposedAuthor ? 0.25 : 0;
  if (c.isUnderexposedAuthor) reasons.push("underexposed_contributor");
  const urgency = c.isCampaignRelated ? c.urgencyScore * 0.2 : 0;
  if (urgency > 0) reasons.push("declared_urgency");

  // Diversity / non-engagement: deliberately ignore likes/reposts/follower count
  const score = fresh * 0.45 + topic * 0.35 + underexposed + urgency;
  return { score, reasons };
}

export function allocateDiscoverPage(
  candidates: FeedCandidate[],
  settings: DiscoverSettingsInput,
  pageSize = 20,
  now = new Date(),
): Array<FeedCandidate & { score: number; reasons: string[]; why: string }> {
  const share = Math.min(1, Math.max(0, settings.mutualAidShare));
  const mutualAidSlots = Math.round(pageSize * share);
  const underexposedSlots = Math.round(
    pageSize * RANKING_POLICY.underexposedReserveShare,
  );

  const scored = candidates
    .map((c) => {
      const { score, reasons } = scoreCandidate(c, settings, now);
      return {
        ...c,
        score,
        reasons,
        why: explainWhy(c, reasons),
      };
    })
    .filter((c) => c.score > -Infinity)
    .sort((a, b) => b.score - a.score);

  const selected: typeof scored = [];
  const authorCounts = new Map<string, number>();
  const campaignIds = new Set<string>();

  const take = (
    pool: typeof scored,
    n: number,
    pred: (c: (typeof scored)[0]) => boolean,
  ) => {
    let taken = 0;
    for (const c of pool) {
      if (taken >= n) break;
      if (selected.some((s) => s.id === c.id)) continue;
      if (!pred(c)) continue;
      const ac = authorCounts.get(c.authorId) ?? 0;
      if (ac >= RANKING_POLICY.maxPostsPerAuthorPerPage) continue;
      if (c.isCampaignRelated && campaignIds.has(c.id)) continue;
      selected.push(c);
      authorCounts.set(c.authorId, ac + 1);
      if (c.isCampaignRelated) campaignIds.add(c.id);
      taken += 1;
    }
  };

  // 1) Mutual aid reserve
  take(scored, mutualAidSlots, (c) => c.isCampaignRelated);
  // 2) Underexposed reserve
  take(scored, underexposedSlots, (c) => c.isUnderexposedAuthor);
  // 3) Fill remaining by score
  take(scored, pageSize - selected.length, () => true);

  return selected.slice(0, pageSize);
}

export function explainWhy(
  c: FeedCandidate,
  reasons: string[],
): string {
  const parts: string[] = [];
  if (reasons.includes("topic_interest")) {
    parts.push("It matches topics you follow.");
  }
  if (reasons.includes("freshness")) {
    parts.push("It is recent.");
  }
  if (reasons.includes("underexposed_contributor")) {
    parts.push("We are reserving space for less-seen contributors.");
  }
  if (reasons.includes("declared_urgency") && c.isCampaignRelated) {
    parts.push("It is a mutual-aid update with organizer-declared urgency.");
  }
  if (c.isCampaignRelated) {
    parts.push(
      `Mutual aid allocation is active (policy ${RANKING_POLICY.version}).`,
    );
  }
  if (parts.length === 0) {
    parts.push("Public content within your Discover preferences.");
  }
  parts.push(
    "Ranking does not use paid boosts, follower count as a primary signal, or private messages.",
  );
  return parts.join(" ");
}
