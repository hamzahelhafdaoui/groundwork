import { RANKING_POLICY } from "@/lib/ranking/policy";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ranking policy" };

export default function RankingPolicyPage() {
  return (
    <article className="px-4 py-6 article-prose">
      <h1>Recommendation & ranking policy</h1>
      <p>
        Policy version: <code>{RANKING_POLICY.version}</code> (
        {RANKING_POLICY.name})
      </p>
      <h2>Following</h2>
      <p>
        Genuinely chronological. No silent insertion of recommendations,
        promoted campaigns, or paid content.
      </p>
      <h2>Discover</h2>
      <p>
        Deterministic policy engine using explicit interests, freshness,
        diversity, underexposure reserves, and configurable mutual-aid
        allocation (default {RANKING_POLICY.mutualAidDefaultShare * 100}%).
      </p>
      <h2>Excluded signals</h2>
      <ul>
        {RANKING_POLICY.excludedSignals.map((s) => (
          <li key={s}>
            <code>{s}</code>
          </li>
        ))}
      </ul>
      <h2>Abuse review (separate from ranking)</h2>
      <ul>
        {RANKING_POLICY.abuseReviewSignals.map((s) => (
          <li key={s}>
            <code>{s}</code>
          </li>
        ))}
      </ul>
      <p>
        Moderation penalties are applied separately from ordinary recommendation
        decisions. Explanations never reveal confidential reports or anti-abuse
        secrets.
      </p>
    </article>
  );
}
