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

type AspectOption = { id: string; name: string; memberCount: number };
type DraftState = {
  text: string;
  parts: string[];
  threadMode: boolean;
  cw: string;
};

function loadDraft(): DraftState {
  if (typeof window === "undefined") {
    return { text: "", parts: [""], threadMode: false, cw: "" };
  }
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      return { text: "", parts: [""], threadMode: false, cw: "" };
    }
    const d = JSON.parse(raw) as {
      text?: string;
      parts?: string[];
      threadMode?: boolean;
      cw?: string;
    };
    return {
      text: d.text ?? "",
      parts: d.parts?.length ? d.parts : [""],
      threadMode: Boolean(d.threadMode),
      cw: d.cw ?? "",
    };
  } catch {
    return { text: "", parts: [""], threadMode: false, cw: "" };
  }
}

export function Composer({
  replyToId,
  onPosted,
}: {
  replyToId?: string;
  onPosted?: () => void;
}) {
  const router = useRouter();
  const draft = loadDraft();
  const [text, setText] = useState(draft.text);
  const [threadMode, setThreadMode] = useState(draft.threadMode);
  const [parts, setParts] = useState<string[]>(draft.parts);
  const [cw, setCw] = useState(draft.cw);
  const [showCw, setShowCw] = useState(Boolean(draft.cw));
  const [audience, setAudience] = useState("public");
  const [aspects, setAspects] = useState<AspectOption[]>([]);
  const [selectedAspectIds, setSelectedAspectIds] = useState<string[]>([]);
  const [showPoll, setShowPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollAnswers, setPollAnswers] = useState(["", ""]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [status, setStatus] = useState<
    "idle" | "pending" | "success" | "failed"
  >("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/aspects")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.aspects) setAspects(d.aspects);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const payload = JSON.stringify({ text, parts, threadMode, cw });
    window.localStorage.setItem(DRAFT_KEY, payload);
  }, [text, parts, threadMode, cw]);

  const count = useMemo(() => countPostCharacters(text), [text]);
  const remaining = LIMIT - count;
  const over = remaining < 0;

  const pollPayload =
    showPoll && pollQuestion.trim() && pollAnswers.filter((a) => a.trim()).length >= 2
      ? {
          question: pollQuestion.trim(),
          answers: pollAnswers.map((a) => a.trim()).filter(Boolean),
        }
      : null;

  async function uploadImage(file: File) {
    if (media.length >= 4) return;
    const fd = new FormData();
    fd.append("file", file);
    if (
      audience === "protected" ||
      audience === "followers" ||
      audience === "aspects"
    ) {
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
      if (audience === "aspects" && selectedAspectIds.length === 0) {
        throw new Error("Pick at least one circle");
      }
      const body = threadMode
        ? {
            audience,
            aspectIds:
              audience === "aspects" ? selectedAspectIds : undefined,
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
            aspectIds:
              audience === "aspects" ? selectedAspectIds : undefined,
            poll: pollPayload,
            contentWarning: showCw && cw ? cw : null,
            replyToId: replyToId ?? null,
            media: media.map((item) => ({
              storageKey: item.storageKey,
              mimeType: item.mimeType,
              byteSize: item.byteSize,
              altText: item.altText,
            })),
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
      setShowPoll(false);
      setPollQuestion("");
      setPollAnswers(["", ""]);
      window.localStorage.removeItem(DRAFT_KEY);
      onPosted?.();
      router.push("/home");
      router.refresh();
    } catch (e) {
      setStatus("failed");
      setError(e instanceof Error ? e.message : "failed");
    }
  }

  const canPost =
    !over &&
    status !== "pending" &&
    (threadMode
      ? parts.some((p) => p.trim())
      : Boolean(text.trim()) || media.length > 0 || Boolean(pollPayload));

  return (
    <div className="px-4 py-3 composer-dock">
      <div className="flex gap-2 mb-3 flex-wrap">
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
          <option value="aspects">Circles</option>
        </select>
      </div>

      {audience === "aspects" && (
        <div className="mb-3 flex flex-wrap gap-2">
          {aspects.length === 0 && (
            <p className="text-[13px] text-fg-muted">
              No circles yet — create them in Settings.
            </p>
          )}
          {aspects.map((a) => {
            const on = selectedAspectIds.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() =>
                  setSelectedAspectIds((ids) =>
                    on ? ids.filter((id) => id !== a.id) : [...ids, a.id],
                  )
                }
                className={cn(
                  "h-8 px-3 rounded-full border text-[13px]",
                  on
                    ? "border-accent text-accent"
                    : "border-separator text-fg-muted",
                )}
              >
                {a.name} ({a.memberCount})
              </button>
            );
          })}
        </div>
      )}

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

      {showPoll && !threadMode && (
        <div className="mt-3 space-y-2 border border-separator rounded-xl p-3">
          <input
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            placeholder="Poll question"
            className="w-full h-10 rounded-lg border border-separator bg-black px-3 text-[14px]"
          />
          {pollAnswers.map((a, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={a}
                onChange={(e) => {
                  const next = [...pollAnswers];
                  next[i] = e.target.value;
                  setPollAnswers(next);
                }}
                placeholder={`Option ${i + 1}`}
                className="flex-1 h-9 rounded-lg border border-separator bg-black px-3 text-[14px]"
              />
              {pollAnswers.length > 2 && (
                <button
                  type="button"
                  className="text-fg-muted"
                  aria-label="Remove option"
                  onClick={() =>
                    setPollAnswers(pollAnswers.filter((_, j) => j !== i))
                  }
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          {pollAnswers.length < 8 && (
            <button
              type="button"
              onClick={() => setPollAnswers([...pollAnswers, ""])}
              className="text-[13px] text-accent"
            >
              + Add option
            </button>
          )}
        </div>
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
        {!threadMode && (
          <button
            type="button"
            onClick={() => setShowPoll((v) => !v)}
            className="text-[13px] text-fg-muted hover:text-fg px-2 h-9"
          >
            Poll
          </button>
        )}
        <span
          className={cn(
            "ms-auto text-[13px] tabular-nums",
            over ? "text-danger" : remaining <= 20 ? "text-warning" : "text-fg-muted",
          )}
        >
          {remaining}
        </span>
        <Button onClick={publish} disabled={!canPost}>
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
