import Link from "next/link";
import { listCampaigns } from "@/lib/modules/campaigns";
import { getSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mutual Aid" };

function formatTotal(c: {
  totalSource: string;
  reportedTotalCents?: number | null;
  confirmedTotalCents?: number | null;
  currency: string;
  totalsUpdatedAt?: Date | null;
}) {
  if (c.totalSource === "unavailable") return "Total unavailable";
  const cents =
    c.totalSource === "confirmed_provider"
      ? c.confirmedTotalCents
      : c.reportedTotalCents;
  if (cents == null) return "Total unavailable";
  const amount = (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: c.currency || "USD",
  });
  const src =
    c.totalSource === "confirmed_provider"
      ? "confirmed by payment provider"
      : "organizer-reported";
  const when = c.totalsUpdatedAt
    ? ` · updated ${new Date(c.totalsUpdatedAt).toLocaleString()}`
    : "";
  return `${amount} (${src}${when})`;
}

export default async function MutualAidPage() {
  const session = await getSession();
  const items = await listCampaigns(40);

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold">Mutual Aid</h1>
          <p className="text-[14px] text-fg-secondary mt-1">
            Crowdfunding and community support as first-class content. Donation
            clicks are never counted as completed donations.
          </p>
        </div>
        {session?.user && (
          <Link
            href="/mutual-aid/new"
            className="shrink-0 h-10 inline-flex items-center rounded-full bg-accent px-4 text-[14px] font-semibold text-white"
          >
            Create
          </Link>
        )}
      </div>
      {items.length === 0 && (
        <div className="px-4 py-12 text-center">
          <p className="text-[15px] font-medium">No active campaigns yet</p>
          <p className="mt-1 text-[14px] text-fg-muted max-w-sm mx-auto leading-relaxed">
            Start a mutual-aid campaign with an honest total source — clicks are
            never counted as donations.
          </p>
          {session?.user ? (
            <Link
              href="/mutual-aid/new"
              className="mt-5 inline-flex h-10 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-white"
            >
              Create a campaign
            </Link>
          ) : (
            <Link
              href="/register"
              className="mt-5 inline-flex h-10 items-center rounded-full border border-separator px-5 text-[14px] font-semibold hover:bg-bg-hover"
            >
              Create an account to host
            </Link>
          )}
        </div>
      )}
      <ul>
        {items.map((c) => (
          <li key={c.id} className="border-b border-separator">
            <Link
              href={`/mutual-aid/${c.id}`}
              className="block px-4 py-4 hover:bg-bg-hover"
            >
              <p className="text-[12px] uppercase tracking-wide text-fg-muted">
                {c.category}
                {c.locationLabel ? ` · ${c.locationLabel}` : ""}
              </p>
              <h2 className="text-[17px] font-semibold mt-0.5">{c.title}</h2>
              <p className="text-[14px] text-fg-secondary mt-1 line-clamp-2">
                {c.description}
              </p>
              <p className="text-[13px] text-fg-muted mt-2">
                {formatTotal(c)}
                {c.donationDomain ? ` · via ${c.donationDomain}` : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
