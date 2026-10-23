import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getVideo } from "@/lib/modules/videos";
import { VideoPlayer } from "@/components/videos/video-player";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const session = await getSession();
  const video = await getVideo(id, session?.user?.id ?? null);
  return { title: video?.title ?? "Video" };
}

export default async function VideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const video = await getVideo(id, session?.user?.id ?? null);
  if (!video) notFound();

  return (
    <div className="px-4 py-4">
      <Link href="/videos" className="text-[14px] text-accent hover:underline">
        ← Videos
      </Link>
      <h1 className="text-[22px] font-bold mt-3">{video.title}</h1>
      <p className="text-[14px] text-fg-secondary mt-1">
        @{video.author.handle} · {video.processingState} · {video.audience}
      </p>
      {video.audienceExplanation && (
        <p className="mt-2 text-[13px] text-warning leading-relaxed">
          {video.audienceExplanation}
        </p>
      )}
      <div className="mt-4">
        <VideoPlayer video={video} />
      </div>
      {video.description && (
        <p className="mt-4 text-[15px] whitespace-pre-wrap">
          {video.description}
        </p>
      )}
      {video.transcriptText && (
        <details className="mt-4 rounded-xl border border-separator p-3">
          <summary className="cursor-pointer text-[14px] font-medium">
            Transcript
          </summary>
          <p className="mt-2 text-[14px] text-fg-secondary whitespace-pre-wrap">
            {video.transcriptText}
          </p>
        </details>
      )}
    </div>
  );
}
