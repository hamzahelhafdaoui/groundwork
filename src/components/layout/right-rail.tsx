import Link from "next/link";
import { listCampaigns } from "@/lib/modules/campaigns";
import { listTrainingRooms } from "@/lib/livekit/rooms";
import { listPdfs } from "@/lib/modules/pdfs";

export async function RightRail() {
  const [campaigns, rooms, pdfs] = await Promise.all([
    listCampaigns(3).catch(() => []),
    listTrainingRooms(3).catch(() => []),
    listPdfs({ limit: 3 }).catch(() => []),
  ]);

  return (
    <aside className="hidden xl:block w-[320px] shrink-0 sticky top-0 h-[100dvh] overflow-y-auto py-3 ps-4 pe-2">
      <section className="mb-6">
        <h2 className="text-[14px] font-semibold text-fg-secondary mb-3 px-1">
          Mutual aid nearby in spirit
        </h2>
        <ul className="space-y-3">
          {campaigns.length === 0 && (
            <li className="text-[14px] text-fg-muted px-1">
              No active campaigns yet.
            </li>
          )}
          {campaigns.map((c) => (
            <li key={c.id}>
              <Link
                href={`/mutual-aid/${c.id}`}
                className="block rounded-xl px-3 py-2 hover:bg-bg-hover"
              >
                <p className="text-[15px] font-medium leading-snug">{c.title}</p>
                <p className="text-[13px] text-fg-muted mt-0.5 capitalize">
                  {c.category}
                  {c.donationDomain ? ` · ${c.donationDomain}` : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="text-[14px] font-semibold text-fg-secondary mb-3 px-1">
          Upcoming training
        </h2>
        <ul className="space-y-3">
          {rooms.length === 0 && (
            <li className="text-[14px] text-fg-muted px-1">
              No scheduled sessions.
            </li>
          )}
          {rooms.map((r) => (
            <li key={r.id}>
              <Link
                href={`/training/${r.id}`}
                className="block rounded-xl px-3 py-2 hover:bg-bg-hover"
              >
                <p className="text-[15px] font-medium leading-snug flex items-center gap-2">
                  {r.status === "live" && (
                    <span
                      className="inline-block h-2 w-2 rounded-full live-dot"
                      aria-label="Live"
                    />
                  )}
                  {r.title}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-[14px] font-semibold text-fg-secondary mb-3 px-1">
          Useful resources
        </h2>
        <ul className="space-y-3">
          {pdfs.length === 0 && (
            <li className="text-[14px] text-fg-muted px-1">
              Library is empty — submit a document.
            </li>
          )}
          {pdfs.map((p) => (
            <li key={p.id}>
              <Link
                href={`/library/${p.id}`}
                className="block rounded-xl px-3 py-2 hover:bg-bg-hover"
              >
                <p className="text-[15px] font-medium leading-snug">{p.title}</p>
                <p className="text-[13px] text-fg-muted mt-0.5">
                  {p.authorName} · {p.language}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
