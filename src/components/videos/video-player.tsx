"use client";

import { useState } from "react";

type Video = {
  id: string;
  processingState: string;
  processingError?: string | null;
  renditions?: Array<{
    quality: string;
    url: string;
    width: number;
    height: number;
  }> | null;
  title: string;
};

export function VideoPlayer({ video }: { video: Video }) {
  const [lowData, setLowData] = useState(false);

  if (video.processingState === "uploading" || video.processingState === "processing") {
    return (
      <div className="aspect-video rounded-xl border border-separator bg-[#0a0a0a] flex items-center justify-center text-[14px] text-fg-muted">
        Processing… {video.processingError ?? ""}
      </div>
    );
  }

  if (video.processingState === "failed") {
    return (
      <div className="aspect-video rounded-xl border border-danger/40 bg-[#0a0a0a] flex items-center justify-center text-[14px] text-danger">
        Processing failed — recoverable. Re-upload or retry the worker job.
      </div>
    );
  }

  const renditions = video.renditions ?? [];
  const src =
    (lowData
      ? renditions.find((r) => r.quality === "360p")?.url
      : renditions.find((r) => r.quality === "original")?.url) ??
    renditions[0]?.url;

  if (!src) {
    return (
      <div className="aspect-video rounded-xl border border-separator flex items-center justify-center text-[14px] text-fg-muted">
        No playback rendition yet.
      </div>
    );
  }

  return (
    <div>
      <video
        controls
        playsInline
        preload="metadata"
        // Do not autoplay audio
        className="w-full rounded-xl border border-separator bg-black aspect-video"
        src={src}
        aria-label={video.title}
      >
        <track kind="captions" />
      </video>
      <label className="mt-2 flex items-center gap-2 text-[13px] text-fg-secondary">
        <input
          type="checkbox"
          checked={lowData}
          onChange={(e) => setLowData(e.target.checked)}
        />
        Low-data mode
      </label>
    </div>
  );
}
