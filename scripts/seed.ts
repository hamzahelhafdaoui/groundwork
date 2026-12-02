import "dotenv/config";
import { eq } from "drizzle-orm";
import { hashPassword } from "../src/lib/auth/password";
import { db } from "../src/lib/db/client";
import { newId } from "../src/lib/db/ids";
import {
  account,
  articles,
  campaigns,
  follows,
  posts,
  user,
  userInterests,
} from "../src/lib/db/schema";

/**
 * Fictional development data only — no invented real fundraisers,
 * endorsements, donation totals, or testimonials.
 */
async function main() {
  console.log("Seeding fictional Groundwork demo data…");

  const passwordHash = await hashPassword("groundwork-demo-pass");

  const users = [
    {
      id: "user_demo_organizer",
      handle: "river_coop",
      name: "River Cooperative (demo)",
      email: "organizer@example.test",
      bio: "Fictional mutual-aid organizer for local development demos.",
    },
    {
      id: "user_demo_journalist",
      handle: "notes_from_field",
      name: "Field Notes (demo)",
      email: "journalist@example.test",
      bio: "Fictional educator account. Posts are synthetic.",
    },
    {
      id: "user_demo_newcomer",
      handle: "new_sprout",
      name: "New Sprout (demo)",
      email: "newcomer@example.test",
      bio: "Underexposed fictional contributor for ranking tests.",
    },
  ];

  for (const u of users) {
    await db
      .insert(user)
      .values({
        id: u.id,
        handle: u.handle,
        name: u.name,
        email: u.email,
        emailVerified: true,
        bio: u.bio,
        visibility: "public",
        isModerator: u.id === "user_demo_organizer",
        isAdmin: u.id === "user_demo_organizer",
      })
      .onConflictDoNothing();

    if (u.id === "user_demo_organizer") {
      await db
        .update(user)
        .set({ isModerator: true, isAdmin: true })
        .where(eq(user.id, u.id));
    }

    await db
      .insert(account)
      .values({
        id: `acc_${u.id}`,
        accountId: u.id,
        providerId: "credential",
        userId: u.id,
        password: passwordHash,
      })
      .onConflictDoNothing();
  }

  await db
    .insert(follows)
    .values({
      followerId: "user_demo_newcomer",
      followingId: "user_demo_organizer",
      status: "accepted",
    })
    .onConflictDoNothing();

  await db
    .insert(follows)
    .values({
      followerId: "user_demo_newcomer",
      followingId: "user_demo_journalist",
      status: "accepted",
    })
    .onConflictDoNothing();

  const post1 = newId("post");
  await db.insert(posts).values({
    id: post1,
    authorId: "user_demo_organizer",
    text: "Workshop this Saturday on community compost systems. Bring questions — fictional demo post.",
    characterCount: 90,
    audience: "public",
  }).onConflictDoNothing();

  await db.insert(posts).values({
    id: newId("post"),
    authorId: "user_demo_journalist",
    text: "New guide draft: documenting water quality tests for neighborhood gardens. #research #water",
    characterCount: 95,
    audience: "public",
  }).onConflictDoNothing();

  await db.insert(posts).values({
    id: newId("post"),
    authorId: "user_demo_newcomer",
    text: "First post from a new fictional organizer learning aquaponics notes.",
    characterCount: 70,
    audience: "public",
  }).onConflictDoNothing();

  await db.insert(articles).values({
    id: "art_demo_compost",
    authorId: "user_demo_journalist",
    title: "A fictional primer on neighborhood compost loops",
    slug: "fictional-compost-primer",
    contentJson: {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "This essay is synthetic development content for Groundwork.",
            },
          ],
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Why loops matter" }],
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Collective infrastructure starts with shared maintenance habits.",
            },
          ],
        },
      ],
    },
    contentHtml:
      "<p>This essay is synthetic development content for Groundwork.</p><h2>Why loops matter</h2><p>Collective infrastructure starts with shared maintenance habits.</p>",
    excerpt: "Synthetic development essay about compost loops.",
    status: "published",
    publishedAt: new Date(),
    audience: "public",
  }).onConflictDoNothing();

  await db.insert(campaigns).values({
    id: "camp_demo_seedlings",
    organizerId: "user_demo_organizer",
    title: "Demo: shared seedling trays (fictional)",
    slug: "demo-seedling-trays",
    description:
      "Fictional campaign for development. No real donations. Totals unavailable until a provider is connected.",
    category: "infrastructure",
    locationLabel: "Example Region",
    currency: "USD",
    goalAmountCents: 50000,
    totalSource: "unavailable",
    donationUrl: "https://example.test/donate/demo",
    donationDomain: "example.test",
    audience: "public",
    status: "active",
    reviewLabels: [
      {
        label: "Organizer information provided",
        checkedBy: "demo_reviewer",
        checkedAt: new Date().toISOString(),
      },
    ],
  }).onConflictDoNothing();

  await db
    .insert(userInterests)
    .values({
      userId: "user_demo_newcomer",
      topic: "food",
      weight: 2,
    })
    .onConflictDoNothing();

  console.log("Seed complete.");
  console.log("Demo logins (password: groundwork-demo-pass):");
  for (const u of users) {
    console.log(`  ${u.email} (@${u.handle})`);
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
