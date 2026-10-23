import { describe, expect, it } from "vitest";
import {
  allocateDiscoverPage,
  RANKING_POLICY,
  type FeedCandidate,
} from "../src/lib/ranking/policy";

function cand(partial: Partial<FeedCandidate> & { id: string }): FeedCandidate {
  return {
    type: "post",
    authorId: "a1",
    createdAt: new Date(),
    topics: [],
    isCampaignRelated: false,
    isUnderexposedAuthor: false,
    urgencyScore: 0,
    moderationState: "ok",
    explanationKeys: [],
    ...partial,
  };
}

describe("discover policy", () => {
  it("reserves mutual aid slots and does not key off engagement fields", () => {
    const popular = Array.from({ length: 15 }, (_, i) =>
      cand({
        id: `p${i}`,
        authorId: "popular",
        isUnderexposedAuthor: false,
        createdAt: new Date(Date.now() - i * 1000),
      }),
    );
    const campaigns = Array.from({ length: 8 }, (_, i) =>
      cand({
        id: `c${i}`,
        type: "campaign",
        authorId: `org${i}`,
        isCampaignRelated: true,
        isUnderexposedAuthor: true,
        urgencyScore: 0.5,
      }),
    );
    const unknown = cand({
      id: "u1",
      authorId: "unknown",
      isUnderexposedAuthor: true,
    });

    const page = allocateDiscoverPage(
      [...popular, ...campaigns, unknown],
      {
        mutualAidShare: RANKING_POLICY.mutualAidDefaultShare,
        interests: [],
        showLessEntityIds: new Set(),
        showLessAuthorIds: new Set(),
      },
      20,
    );

    const campaignCount = page.filter((p) => p.isCampaignRelated).length;
    expect(campaignCount).toBeGreaterThanOrEqual(3);
    expect(page.filter((p) => p.authorId === "popular").length).toBeLessThanOrEqual(
      RANKING_POLICY.maxPostsPerAuthorPerPage,
    );
    expect(page.some((p) => p.id === "u1" || p.isUnderexposedAuthor)).toBe(true);
  });

  it("honors show less", () => {
    const page = allocateDiscoverPage(
      [cand({ id: "x1" }), cand({ id: "x2", authorId: "a2" })],
      {
        mutualAidShare: 0,
        interests: [],
        showLessEntityIds: new Set(["x1"]),
        showLessAuthorIds: new Set(),
      },
      10,
    );
    expect(page.map((p) => p.id)).not.toContain("x1");
  });

  it("excludes paid boost style signals from policy doc", () => {
    expect(RANKING_POLICY.excludedSignals).toContain("paid_boost");
    expect(RANKING_POLICY.excludedSignals).toContain("decrypted_dms");
  });
});
