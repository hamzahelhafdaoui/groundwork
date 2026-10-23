import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { getLiveKitStatus, listTrainingRooms } from "@/lib/livekit/rooms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Training Rooms" };

export default async function TrainingPage() {
  const session = await getSession();
  const rooms = await listTrainingRooms(40);
  const livekit = getLiveKitStatus();

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold">Training Rooms</h1>
          <p className="text-[14px] text-fg-secondary mt-1">
            Live audio for practical training and collective learning —
            aquaponics, organizing skills, digital security, and more.
          </p>
        </div>
        {session?.user && (
          <Link
            href="/training/new"
            className="shrink-0 h-10 inline-flex items-center rounded-full bg-accent px-4 text-[14px] font-semibold text-white"
          >
            Host
          </Link>
        )}
      </div>

      {!livekit.available && (
        <div className="mx-4 mt-4 rounded-xl border border-warning/40 bg-warning/10 px-3 py-3 text-[13px] text-fg leading-relaxed">
          <p className="font-semibold text-warning">Live media unavailable</p>
          <p className="mt-1 text-fg-secondary">{livekit.guidance}</p>
          <p className="mt-2 text-fg-muted">
            You can still schedule rooms and attach learning materials. Joining
            live audio requires LiveKit credentials.
          </p>
        </div>
      )}

      <ul className="mt-2">
        {rooms.length === 0 && (
          <li className="px-4 py-10 text-center text-fg-muted">
            No public rooms scheduled.
          </li>
        )}
        {rooms.map((r) => (
          <li key={r.id} className="border-b border-separator">
            <Link
              href={`/training/${r.id}`}
              className="block px-4 py-4 hover:bg-bg-hover"
            >
              <div className="flex items-center gap-2">
                {r.status === "live" && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-danger">
                    <span className="h-2 w-2 rounded-full live-dot" />
                    LIVE
                  </span>
                )}
                <h2 className="text-[16px] font-semibold">{r.title}</h2>
              </div>
              <p className="text-[13px] text-fg-muted mt-1">
                {r.visibility} · {r.status}
                {r.scheduledAt
                  ? ` · ${new Date(r.scheduledAt).toLocaleString()}`
                  : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
