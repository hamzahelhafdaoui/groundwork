import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { newId } from "@/lib/db/ids";
import { user, videos } from "@/lib/db/schema";
import { canViewAuthorContent } from "@/lib/auth/permissions";
import { putObject } from "@/lib/media/storage";

export async function createVideoUpload(input: {
  authorId: string;
  title: string;
  description?: string;
  audience?: string;
  language?: string;
}) {
  const id = newId("vid");
  await db.insert(videos).values({
    id,
    authorId: input.authorId,
    title: input.title,
    description: input.description ?? "",
    audience: input.audience ?? "public",
    language: input.language ?? "en",
    processingState: "uploading",
    uploadProgress: 0,
  });
  return id;
}

export async function saveVideoChunk(input: {
  videoId: string;
  authorId: string;
  data: Buffer;
  mimeType: string;
  progress: number;
  final?: boolean;
}) {
  const v = await db.query.videos.findFirst({
    where: eq(videos.id, input.videoId),
  });
  if (!v || v.authorId !== input.authorId) throw new Error("FORBIDDEN");

  const key = `videos/${input.videoId}/original`;
  if (input.final) {
    await putObject(key, input.data, input.mimeType);
    await db
      .update(videos)
      .set({
        originalKey: key,
        mimeType: input.mimeType,
        byteSize: input.data.length,
        uploadProgress: 100,
        processingState: "processing",
        updatedAt: new Date(),
      })
      .where(eq(videos.id, input.videoId));

    // Enqueue processing — worker will produce renditions
    try {
      const { enqueueVideoProcess } = await import("@/workers/queues");
      await enqueueVideoProcess(input.videoId);
    } catch {
      // Worker may be unavailable in minimal local setups — mark for retry
      await db
        .update(videos)
        .set({
          processingState: "processing",
          processingError: "queued_or_pending_worker",
        })
        .where(eq(videos.id, input.videoId));
    }
  } else {
    await db
      .update(videos)
      .set({
        uploadProgress: Math.min(99, Math.max(0, input.progress)),
        updatedAt: new Date(),
      })
      .where(eq(videos.id, input.videoId));
  }

  return getVideo(input.videoId, input.authorId);
}

export async function markVideoReady(
  videoId: string,
  renditions: Array<{
    quality: string;
    url: string;
    width: number;
    height: number;
  }>,
) {
  await db
    .update(videos)
    .set({
      processingState: "ready",
      renditions,
      publishedAt: new Date(),
      updatedAt: new Date(),
      processingError: null,
    })
    .where(eq(videos.id, videoId));
}

export async function getVideo(id: string, viewerId: string | null) {
  const v = await db.query.videos.findFirst({
    where: and(eq(videos.id, id), isNull(videos.deletedAt)),
  });
  if (!v) return null;

  const author = await db.query.user.findFirst({
    where: eq(user.id, v.authorId),
  });
  if (!author) return null;

  // Unlisted: accessible by link, NOT the same as access-controlled private
  if (v.audience === "unlisted") {
    // anyone with id can view metadata; still check blocks via canView
  }

  const allowed = await canViewAuthorContent({
    viewerId,
    authorId: v.authorId,
    audience: v.audience === "unlisted" ? "public" : v.audience,
    authorVisibility: author.visibility,
  });
  if (!allowed && v.authorId !== viewerId) return null;

  return {
    ...v,
    author: {
      id: author.id,
      handle: author.handle,
      name: author.name,
      image: author.image,
    },
    audienceExplanation:
      v.audience === "unlisted"
        ? "Unlisted means the link is not listed in public feeds. It is not the same as access-controlled private content — anyone with the link can open it."
        : null,
  };
}

export async function listVideos(viewerId: string | null, limit = 20) {
  const rows = await db
    .select()
    .from(videos)
    .where(
      and(
        eq(videos.audience, "public"),
        eq(videos.processingState, "ready"),
        eq(videos.moderationState, "ok"),
        isNull(videos.deletedAt),
      ),
    )
    .orderBy(desc(videos.publishedAt))
    .limit(limit);

  const items = [];
  for (const v of rows) {
    const full = await getVideo(v.id, viewerId);
    if (full) items.push(full);
  }
  return items;
}
