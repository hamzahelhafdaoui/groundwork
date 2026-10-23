import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { newId } from "@/lib/db/ids";
import {
  assertAllowedImage,
  putObject,
} from "@/lib/media/storage";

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

  const max = Number(process.env.POST_MAX_IMAGE_BYTES ?? 5_242_880);
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > max) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }

  try {
    const mime = assertAllowedImage(buf, file.type || "application/octet-stream");
    const id = newId("img");
    const ext = mime.split("/")[1] ?? "bin";
    const key = `uploads/${session.user.id}/${id}.${ext}`;
    await putObject(key, buf, mime);
    return NextResponse.json({
      storageKey: key,
      mimeType: mime,
      byteSize: buf.length,
      url: `/api/media/${encodeURIComponent(key)}`,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "error" },
      { status: 400 },
    );
  }
}
