import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { listPdfs, submitPdf } from "@/lib/modules/pdfs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const items = await listPdfs({
    language: url.searchParams.get("language") ?? undefined,
    subject: url.searchParams.get("subject") ?? undefined,
  });
  return NextResponse.json({
    items,
    note: "Public library documents are readable by the service — not end-to-end encrypted.",
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file_required" }, { status: 400 });
  }
  const data = Buffer.from(await file.arrayBuffer());
  const subjectsRaw = String(form.get("subjects") ?? "");
  try {
    const result = await submitPdf({
      uploaderId: session.user.id,
      title: String(form.get("title") ?? file.name),
      authorName: String(form.get("authorName") ?? "unknown"),
      description: String(form.get("description") ?? ""),
      language: String(form.get("language") ?? "en"),
      subjects: subjectsRaw
        ? subjectsRaw.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      publicationYear: form.get("publicationYear")
        ? Number(form.get("publicationYear"))
        : null,
      edition: form.get("edition") ? String(form.get("edition")) : undefined,
      sourceInfo: form.get("sourceInfo")
        ? String(form.get("sourceInfo"))
        : undefined,
      rightsInfo: form.get("rightsInfo")
        ? String(form.get("rightsInfo"))
        : undefined,
      data,
      claimedMime: file.type || "application/pdf",
    });
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
