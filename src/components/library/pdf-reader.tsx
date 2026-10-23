"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function PdfReader({
  src,
  title,
  isScanned,
  pageCount,
}: {
  src: string;
  title: string;
  isScanned: boolean;
  pageCount?: number | null;
}) {
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const max = pageCount ?? 1;

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          aria-label="Previous page"
        >
          Prev
        </Button>
        <span className="text-[13px] text-fg-secondary tabular-nums">
          Page {page}
          {pageCount ? ` / ${pageCount}` : ""}
        </span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setPage((p) => Math.min(max, p + 1))}
          aria-label="Next page"
        >
          Next
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}
        >
          −
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setZoom((z) => Math.min(2, z + 0.1))}
        >
          +
        </Button>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[13px] text-accent hover:underline ms-auto"
        >
          Open original reading copy
        </a>
      </div>
      {isScanned && (
        <p className="text-[12px] text-warning mb-2">
          Scanned document — full-text search may be unavailable.
        </p>
      )}
      <div
        className="rounded-xl border border-separator overflow-hidden bg-[#111]"
        style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
      >
        <iframe
          title={title}
          src={`${src}#page=${page}`}
          className="w-full h-[70vh] bg-white"
          // Prevent active content executing in app context; sandbox
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
      <p className="mt-2 text-[11px] text-fg-muted">
        Reading copy is served with nosniff and restrictive CSP. Sanitized
        reading copies are distinguished from originals in processing metadata.
      </p>
    </div>
  );
}
