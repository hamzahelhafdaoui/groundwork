import Link from "next/link";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Welcome",
  description:
    "Organize, learn, and support one another — short posts, essays, mutual aid, training rooms, and a community library.",
};

export default async function WelcomePage() {
  const session = await getSession();
  if (session?.user) redirect("/home");

  const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "Groundwork";

  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(10,132,255,0.35), transparent), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(52,199,89,0.12), transparent)",
        }}
      />
      <section className="relative px-4 pt-10 pb-8 border-b border-separator animate-fade-up">
        <p className="text-[13px] uppercase tracking-[0.14em] text-fg-muted mb-3">
          Community platform
        </p>
        <h1 className="text-[34px] font-bold leading-[1.1] tracking-tight">
          {appName}
        </h1>
        <p className="mt-3 text-[16px] text-fg-secondary leading-relaxed max-w-md">
          Short posts at the center. Articles, videos, mutual aid, training
          rooms, and a PDF library share one account and one design — built for
          organizers, journalists, educators, and mutual-aid networks.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/register"
            className="inline-flex h-12 items-center rounded-full bg-accent px-6 text-[15px] font-semibold text-white hover:bg-[#0071e3] transition-colors"
          >
            Create account
          </Link>
          <Link
            href="/explore"
            className="inline-flex h-12 items-center rounded-full border border-separator px-6 text-[15px] font-semibold hover:bg-bg-hover transition-colors"
          >
            Explore public feed
          </Link>
        </div>
        <p className="mt-4 text-[13px] text-fg-muted">
          Already have an account?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </section>

      <section className="relative px-4 py-8 border-b border-separator">
        <h2 className="text-[18px] font-semibold">What you can do</h2>
        <ul className="mt-4 space-y-4">
          {[
            {
              t: "Chronological Following",
              d: "No ads, no paid boosts, no silent recommendation insertions.",
            },
            {
              t: "Mutual aid as first-class content",
              d: "Campaigns with honest total sources — clicks are never counted as donations.",
            },
            {
              t: "Publish & learn",
              d: "Essays, videos, training rooms, and a searchable PDF library with discussion.",
            },
            {
              t: "Privacy-minded defaults",
              d: "Pseudonymous accounts, protected audiences, E2EE DMs when Matrix is configured.",
            },
          ].map((item) => (
            <li key={item.t}>
              <p className="text-[15px] font-medium">{item.t}</p>
              <p className="text-[14px] text-fg-secondary mt-0.5 leading-relaxed">
                {item.d}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="relative px-4 py-8">
        <h2 className="text-[18px] font-semibold">Launch notes</h2>
        <p className="mt-2 text-[14px] text-fg-secondary leading-relaxed">
          Encrypted messaging and live training media need Matrix and LiveKit
          credentials. Until then those sections show honest unavailable states —
          not fake success screens. Read community guidelines and ranking policy
          before posting.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-[14px]">
          <Link href="/legal/guidelines" className="text-accent hover:underline">
            Guidelines
          </Link>
          <Link href="/legal/ranking" className="text-accent hover:underline">
            Ranking policy
          </Link>
          <Link href="/legal/privacy" className="text-accent hover:underline">
            Privacy draft
          </Link>
        </div>
      </section>
    </div>
  );
}
