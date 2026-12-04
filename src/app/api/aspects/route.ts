import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import {
  addAspectMember,
  createAspect,
  deleteAspect,
  listAspects,
  removeAspectMember,
} from "@/lib/modules/aspects";

export async function GET() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const items = await listAspects(session.user.id);
  return NextResponse.json({ aspects: items });
}

const createSchema = z.object({
  name: z.string().min(1).max(40),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = createSchema.parse(await req.json());
  try {
    const aspect = await createAspect(session.user.id, body.name);
    return NextResponse.json({ aspect }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}

const mutateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("delete"),
    aspectId: z.string(),
  }),
  z.object({
    action: z.literal("add_member"),
    aspectId: z.string(),
    memberId: z.string(),
  }),
  z.object({
    action: z.literal("remove_member"),
    aspectId: z.string(),
    memberId: z.string(),
  }),
]);

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = mutateSchema.parse(await req.json());
  try {
    if (body.action === "delete") {
      await deleteAspect(session.user.id, body.aspectId);
    } else if (body.action === "add_member") {
      await addAspectMember(session.user.id, body.aspectId, body.memberId);
    } else {
      await removeAspectMember(session.user.id, body.aspectId, body.memberId);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
