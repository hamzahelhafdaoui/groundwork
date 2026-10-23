import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getTrainingRoom } from "@/lib/livekit/rooms";
import { TrainingRoomClient } from "@/components/training/room-client";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const session = await getSession();
  const room = await getTrainingRoom(id, session?.user?.id ?? null);
  // Avoid leaking private room titles in notifications/metadata unnecessarily
  if (room?.visibility === "private") return { title: "Private training room" };
  return { title: room?.title ?? "Training room" };
}

export default async function TrainingRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const room = await getTrainingRoom(id, session?.user?.id ?? null);
  if (!room) notFound();

  return (
    <div className="px-4 py-4">
      <Link href="/training" className="text-[14px] text-accent hover:underline">
        ← Training Rooms
      </Link>
      <h1 className="text-[22px] font-bold mt-3 flex items-center gap-2">
        {room.status === "live" && (
          <span className="h-2.5 w-2.5 rounded-full live-dot" aria-label="Live" />
        )}
        {room.title}
      </h1>
      <p className="text-[14px] text-fg-secondary mt-1">
        {room.visibility} · {room.status}
        {room.e2eeRequired ? " · E2EE required" : ""}
      </p>
      {room.description && (
        <p className="mt-3 text-[15px] whitespace-pre-wrap">{room.description}</p>
      )}

      <div className="mt-4 rounded-xl border border-separator p-3 text-[13px] text-fg-secondary space-y-2 leading-relaxed">
        <p>{room.securityNotices.publicRooms}</p>
        <p>{room.securityNotices.privateE2ee}</p>
        <p>{room.securityNotices.recording}</p>
        <p>{room.securityNotices.signaling}</p>
      </div>

      {(room.materials?.length ?? 0) > 0 && (
        <section className="mt-4">
          <h2 className="text-[15px] font-semibold">Learning materials</h2>
          <ul className="mt-2 space-y-1">
            {room.materials!.map((m, i) => (
              <li key={i} className="text-[14px]">
                {m.title}{" "}
                <span className="text-fg-muted">
                  ({m.type}
                  {m.approved ? "" : ", pending approval"})
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <TrainingRoomClient
        roomId={room.id}
        e2eeRequired={room.e2eeRequired}
        livekit={room.livekit}
        signedIn={Boolean(session?.user)}
      />
    </div>
  );
}
