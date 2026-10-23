import { FeedView } from "@/components/feed/feed-view";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { cookies } from "next/headers";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const locale = (await cookies()).get("gw_locale")?.value ?? "en";
  const dict = getDictionary(locale);
  return <FeedView dict={dict} initialMode="following" />;
}
