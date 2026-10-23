import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getCampaign } from "@/lib/modules/campaigns";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const session = await getSession();
  const c = await getCampaign(id, session?.user?.id ?? null);
  return { title: c?.title ?? "Campaign" };
}

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const c = await getCampaign(id, session?.user?.id ?? null);
  if (!c) notFound();

  return (
    <div className="px-4 py-4">
      <Link
        href="/mutual-aid"
        className="text-[14px] text-accent hover:underline"
      >
        ← Mutual Aid
      </Link>
      <p className="mt-3 text-[12px] uppercase tracking-wide text-fg-muted">
        {c.category}
        {c.locationLabel ? ` · ${c.locationLabel}` : ""}
      </p>
      <h1 className="text-[24px] font-bold mt-1">{c.title}</h1>
      {c.organizer && (
        <p className="text-[14px] text-fg-secondary mt-1">
          Organized by{" "}
          <Link
            href={`/u/${c.organizer.handle}`}
            className="text-fg hover:underline"
          >
            @{c.organizer.handle}
          </Link>
        </p>
      )}
      <p className="mt-4 text-[15px] whitespace-pre-wrap leading-relaxed">
        {c.description}
      </p>
      {c.beneficiaryDescription && (
        <div className="mt-4 rounded-xl border border-separator p-3">
          <p className="text-[13px] font-semibold">About beneficiaries</p>
          <p className="text-[14px] text-fg-secondary mt-1 whitespace-pre-wrap">
            {c.beneficiaryDescription}
          </p>
        </div>
      )}

      <div className="mt-4 rounded-xl border border-separator p-3 space-y-2">
        <p className="text-[14px] font-semibold">Funding status</p>
        <p className="text-[14px] text-fg-secondary">
          Source: {c.totalSource.replaceAll("_", " ")}
          {c.totalsUpdatedAt
            ? ` · last update ${new Date(c.totalsUpdatedAt).toLocaleString()}`
            : ""}
        </p>
        <p className="text-[13px] text-fg-muted leading-relaxed">
          {c.fundraisingDisclaimer}
        </p>
        {c.donationUrl && (
          <a
            href={c.donationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-white"
          >
            Donate via {c.donationDomain}
          </a>
        )}
      </div>

      {(c.reviewLabels?.length ?? 0) > 0 && (
        <div className="mt-4 rounded-xl border border-separator p-3">
          <p className="text-[14px] font-semibold">Review labels</p>
          <p className="text-[12px] text-fg-muted mt-1">
            Labels describe what was checked — not a guarantee that fraud is
            impossible.
          </p>
          <ul className="mt-2 space-y-1">
            {c.reviewLabels!.map((l, i) => (
              <li key={i} className="text-[13px] text-fg-secondary">
                {l.label} · {l.checkedBy} ·{" "}
                {new Date(l.checkedAt).toLocaleDateString()}
              </li>
            ))}
          </ul>
        </div>
      )}

      <section className="mt-6">
        <h2 className="text-[17px] font-semibold">Updates</h2>
        {c.updates.length === 0 && (
          <p className="text-[14px] text-fg-muted mt-2">No updates yet.</p>
        )}
        <ul className="mt-2 space-y-3">
          {c.updates.map((u) => (
            <li key={u.id} className="rounded-xl border border-separator p-3">
              <p className="font-medium text-[15px]">{u.title}</p>
              <p className="text-[14px] text-fg-secondary mt-1 whitespace-pre-wrap">
                {u.body}
              </p>
              <p className="text-[12px] text-fg-muted mt-2">
                {new Date(u.createdAt).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
