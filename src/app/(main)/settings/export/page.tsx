import Link from "next/link";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Data export" };

export default async function ExportPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login?next=/settings/export");

  return (
    <div className="px-4 py-4 space-y-4">
      <h1 className="text-[20px] font-bold">Data export</h1>
      <p className="text-[14px] text-fg-secondary leading-relaxed">
        Download a JSON export of your account metadata, posts, articles,
        campaigns, likes, bookmarks, and follow graph.
      </p>
      <p className="text-[13px] text-fg-muted leading-relaxed">
        Encrypted direct messages are never included from the server. Export
        decrypted DMs from a Matrix client when messaging is configured.
      </p>
      <a
        href="/api/export"
        className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-white hover:bg-[#0071e3]"
      >
        Download export
      </a>
      <p className="text-[13px]">
        <Link href="/settings" className="text-accent hover:underline">
          Back to settings
        </Link>
      </p>
    </div>
  );
}
