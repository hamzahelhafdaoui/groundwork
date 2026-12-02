"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { countPostCharacters } from "@/lib/utils/text";
import { cn } from "@/lib/utils/cn";

const LIMIT = Number(process.env.NEXT_PUBLIC_POST_CHAR_LIMIT ?? 280);
const DRAFT_KEY = "groundwork:compose-draft";

type MediaItem = {
  storageKey: string;
  mimeType: string;
  byteSize: number;
  altText: string;
  url: string;
};

export function Composer({
  replyToId,
  onPosted,
}: {
  replyToId?: string;
  onPosted?: () => void;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [threadMode, setThreadMode] = useState(false);
  const [parts, setParts] = useState<string[]>([""]);
  const [cw, setCw] = useState("");
  const [showCw, setShowCw] = useState(false);
  const [audience, setAudience] = useState("public");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [status, setStatus] = useState<
    "idle" | "pending" | "success" | "failed"
  >("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as {
          text?: string;
          parts?: string[];
          threadMode?: boolean;
          cw?: string;
        };
        if (d.text) setText(d.text);
        if (d.parts) setParts(d.parts);
        if (d.threadMode) setThreadMode(d.threadMode);
        if (d.cw) {
          setCw(d.cw);
          setShowCw(true);
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const payload = JSON.stringify({ text, parts, threadMode, cw });
    localStorage.setItem(DRAFT_KEY, payload);
  }, [text, parts, threadMode, cw]);

  const count = useMemo(() => countPostCharacters(text), [text]);
  const remaining = LIMIT - count;
  const over = remaining < 0;

  async function uploadImage(file: File) {
    if (media.length >= 4) return;
    const fd = new FormData();
    fd.append("file", file);
    // Protected / followers-only posts must not land as public Blob URLs
    if (audience === "protected" || audience === "followers") {
      fd.append("access", "private");
    }
    const res = await fetch("/api/media/upload", { method: "POST", body: fd });
    if (!res.ok) {
      setError("Image upload failed");
      return;
    }
    const data = await res.json();
    setMedia((m) => [
      ...m,
      {
        storageKey: data.storageKey,
        mimeType: data.mimeType,
        byteSize: data.byteSize,
        altText: "",
        url: data.url,
      },
    ]);
  }

  async function publish() {
    setStatus("pending");
    setError(null);
    try {
      const body = threadMode
        ? {
            audience,
            thread: parts
              .map((p) => p.trim())
              .filter(Boolean)
              .map((t) => ({
                text: t,
                contentWarning: showCw ? cw : undefined,
              })),
          }
        : {
            text,
            audience,
            contentWarning: showCw && cw ? cw : null,
            replyToId: replyToId ?? null,
            media: media.map(({ url: _u, ...rest }) => rest),
          };

      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "failed");
      }
      setStatus("success");
      setText("");
      setParts([""]);
      setMedia([]);
      setCw("");
      localStorage.removeItem(DRAFT_KEY);
      onPosted?.();
      router.push("/home");
      router.refresh();
    } catch (e) {
      setStatus("failed");
      setError(e instanceof Error ? e.message : "failed");
    }
  }

  return (
    <div className="px-4 py-3 composer-dock">
      <div className="flex gap-2 mb-3">
        <button
          type="button"
          onClick={() => setThreadMode(false)}
          className={cn(
            "text-[14px] px-3 h-9 rounded-full border",
            !threadMode
              ? "border-accent text-accent"
              : "border-separator text-fg-muted",
          )}
        >
          Post
        </button>
        <button
          type="button"
          onClick={() => setThreadMode(true)}
          className={cn(
            "text-[14px] px-3 h-9 rounded-full border",
            threadMode
              ? "border-accent text-accent"
              : "border-separator text-fg-muted",
          )}
        >
          Thread
        </button>
        <select
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          className="ms-auto h-9 rounded-full border border-separator bg-black px-3 text-[13px]"
          aria-label="Audience"
        >
          <option value="public">Public</option>
          <option value="protected">Followers (protected)</option>
          <option value="mentioned">Mentioned only</option>
        </select>
      </div>

      {!threadMode ? (
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What is happening in your community?"
          aria-label="Post text"
          className="border-0 bg-transparent px-0 text-[17px] min-h-[120px] focus-visible:ring-0"
        />
      ) : (
        <div className="space-y-3">
          {parts.map((p, i) => (
            <div key={i} className="relative">
              <Textarea
                value={p}
                onChange={(e) => {
                  const next = [...parts];
                  next[i] = e.target.value;
                  setParts(next);
                }}
                placeholder={`Post ${i + 1}`}
                className="border border-separator min-h-[80px]"
              />
              {parts.length > 1 && (
                <button
                  type="button"
                  className="absolute top-2 end-2 text-fg-muted"
                  aria-label="Remove"
                  onClick={() => setParts(parts.filter((_, j) => j !== i))}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setParts([...parts, ""])}
            className="text-[14px] text-accent"
          >
            + Add to thread
          </button>
        </div>
      )}

      {showCw && (
        <input
          value={cw}
          onChange={(e) => setCw(e.target.value)}
          placeholder="Content warning"
          className="mt-2 w-full h-10 rounded-lg border border-separator bg-black px-3 text-[14px]"
        />
      )}

      {media.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {media.map((m, i) => (
            <div key={m.storageKey} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.url}
                alt={m.altText || ""}
                className="rounded-xl w-full h-32 object-cover"
              />
              <input
                value={m.altText}
                onChange={(e) => {
                  const next = [...media];
                  next[i] = { ...m, altText: e.target.value };
                  setMedia(next);
                }}
                placeholder="Alt text"
                className="mt-1 w-full h-9 rounded-lg border border-separator bg-black px-2 text-[13px]"
              />
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center gap-2 border-t border-separator pt-3">
        <label className="touch-target flex items-center justify-center rounded-full hover:bg-bg-hover cursor-pointer text-accent">
          <ImagePlus className="h-5 w-5" />
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void uploadImage(f);
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => setShowCw((v) => !v)}
          className="text-[13px] text-fg-muted hover:text-fg px-2 h-9"
        >
          CW
        </button>
        <span
          className={cn(
            "ms-auto text-[13px] tabular-nums",
            over ? "text-danger" : remaining <= 20 ? "text-warning" : "text-fg-muted",
          )}
        >
          {remaining}
        </span>
        <Button
          onClick={publish}
          disabled={over || status === "pending" || (!threadMode && !text.trim() && media.length === 0)}
        >
          {status === "pending" ? "Publishing…" : "Post"}
        </Button>
      </div>

      {status === "failed" && (
        <p className="mt-2 text-[13px] text-danger" role="alert">
          Publishing failed{error ? `: ${error}` : ""}. Draft preserved — retry.
        </p>
      )}
      {status === "success" && (
        <p className="mt-2 text-[13px] text-success">Published.</p>
      )}
      <p className="mt-3 text-[11px] text-fg-muted leading-relaxed">
        Character limit {LIMIT} (configurable). URLs count as 23 graphemes;
        emoji counted as grapheme clusters. See docs/CHARACTER_COUNTING.md.
      </p>
    </div>
  );
}
