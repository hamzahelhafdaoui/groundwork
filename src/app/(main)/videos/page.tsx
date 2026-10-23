import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { listVideos } from "@/lib/modules/videos";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Videos" };

export default async function VideosPage() {
  const session = await getSession();
  const items = await listVideos(session?.user?.id ?? null);

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold">Videos</h1>
          <p className="text-[14px] text-fg-secondary mt-1">
            Educational videos, interviews, and recorded trainings. Audio does
            not autoplay. Not an infinite short-video feed.
          </p>
        </div>
        {session?.user && (
          <Link
            href="/videos/new"
            className="shrink-0 h-10 inline-flex items-center rounded-full bg-accent px-4 text-[14px] font-semibold text-white"
          >
            Upload
          </Link>
        )}
      </div>
      {items.length === 0 && (
        <p className="px-4 py-10 text-center text-fg-muted">
          No ready videos yet.
        </p>
      )}
      <ul>
        {items.map((v) => (
          <li key={v.id} className="border-b border-separator">
            <Link
              href={`/videos/${v.id}`}
              className="flex gap-3 px-4 py-4 hover:bg-bg-hover"
            >
              <div className="h-20 w-32 shrink-0 rounded-lg bg-[#1c1c1e] flex items-center justify-center text-[12px] text-fg-muted overflow-hidden">
                {v.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={v.thumbnailUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  "Video"
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold leading-snug">
                  {v.title}
                </h2>
                <p className="text-[13px] text-fg-muted mt-1">
                  @{v.author.handle} · {v.audience}
                  {v.durationSeconds
                    ? ` · ${Math.round(v.durationSeconds / 60)} min`
                    : ""}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
