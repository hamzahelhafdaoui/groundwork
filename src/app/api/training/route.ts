import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import {
  createTrainingRoom,
  getLiveKitStatus,
  listTrainingRooms,
} from "@/lib/livekit/rooms";

export async function GET() {
  const rooms = await listTrainingRooms();
  const livekit = getLiveKitStatus();
  return NextResponse.json({ rooms, livekit });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = z
    .object({
      title: z.string().min(1).max(200),
      description: z.string().max(5000).optional(),
      subjects: z.array(z.string()).optional(),
      visibility: z.enum(["public", "private"]).default("public"),
      scheduledAt: z.string().datetime().nullable().optional(),
      startNow: z.boolean().optional(),
    })
    .parse(await req.json());

  const room = await createTrainingRoom({
    hostId: session.user.id,
    title: body.title,
    description: body.description,
    subjects: body.subjects,
    visibility: body.visibility,
    scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null,
    startNow: body.startNow,
  });
  return NextResponse.json({ room }, { status: 201 });
}
