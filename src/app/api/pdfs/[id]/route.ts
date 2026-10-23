import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getPdf, listPdfDiscussions, addPdfDiscussion } from "@/lib/modules/pdfs";
import { z } from "zod";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  const { id } = await ctx.params;
  const document = await getPdf(id, session?.user?.id ?? null);
  if (!document) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const discussions = await listPdfDiscussions(id);
  return NextResponse.json({ document, discussions });
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const body = z
    .object({
      text: z.string().min(1).max(4000),
      pageReference: z.number().int().positive().nullable().optional(),
      parentId: z.string().nullable().optional(),
    })
    .parse(await req.json());

  try {
    const discussionId = await addPdfDiscussion({
      pdfId: id,
      authorId: session.user.id,
      text: body.text,
      pageReference: body.pageReference,
      parentId: body.parentId,
    });
    return NextResponse.json({ id: discussionId }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
