import Link from "next/link";
import { FeedView } from "@/components/feed/feed-view";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { cookies } from "next/headers";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Explore" };

const shortcuts = [
  { href: "/articles", label: "Articles" },
  { href: "/videos", label: "Videos" },
  { href: "/mutual-aid", label: "Mutual Aid" },
  { href: "/training", label: "Training Rooms" },
  { href: "/library", label: "PDF Library" },
];

export default async function ExplorePage() {
  const locale = (await cookies()).get("gw_locale")?.value ?? "en";
  const dict = getDictionary(locale);

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator">
        <h1 className="text-[20px] font-bold">Explore</h1>
        <p className="text-[14px] text-fg-secondary mt-1">
          Discover public knowledge, campaigns, and training — without paid
          prominence.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {shortcuts.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="h-9 inline-flex items-center rounded-full border border-separator px-3 text-[13px] hover:bg-bg-hover"
            >
              {s.label}
            </Link>
          ))}
        </div>
      </div>
      <FeedView dict={dict} initialMode="discover" />
    </div>
  );
}
