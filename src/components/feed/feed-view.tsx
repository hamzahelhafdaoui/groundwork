"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PostCard, type PostView } from "@/components/posts/post-card";
import { cn } from "@/lib/utils/cn";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type Mode = "following" | "discover" | "mutual_aid" | "tags";

export function FeedView({
  dict,
  initialMode = "following",
}: {
  dict: Dictionary;
  initialMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [items, setItems] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [policyVersion, setPolicyVersion] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/feed?mode=${mode}`);
      if (res.status === 401) {
        setError("auth_required");
        setItems([]);
        return;
      }
      if (!res.ok) throw new Error("load_failed");
      const data = await res.json();
      setItems(data.items ?? []);
      setPolicyVersion(data.policyVersion ?? null);
    } catch {
      setError("load_failed");
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const tabs: { id: Mode; label: string }[] = [
    { id: "following", label: dict.feed.following },
    { id: "discover", label: dict.feed.discover },
    { id: "tags", label: dict.feed.tags },
    { id: "mutual_aid", label: dict.feed.mutualAid },
  ];

  return (
    <div>
      <div
        className="sticky top-0 lg:top-0 z-20 flex border-b border-separator bg-black/90 backdrop-blur"
        role="tablist"
        aria-label="Feed mode"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={mode === t.id}
            onClick={() => setMode(t.id)}
            className={cn(
              "flex-1 py-3.5 text-[15px] touch-target relative transition-colors",
              mode === t.id
                ? "font-bold text-fg"
                : "text-fg-muted hover:bg-bg-hover",
            )}
          >
            {t.label}
            {mode === t.id && (
              <span className="absolute bottom-0 inset-x-8 h-1 rounded-full bg-accent" />
            )}
          </button>
        ))}
      </div>

      {mode === "following" && (
        <p className="px-4 py-2 text-[12px] text-fg-muted border-b border-separator">
          Chronological from accounts you follow. No injected recommendations or
          paid content.
        </p>
      )}
      {mode === "tags" && (
        <p className="px-4 py-2 text-[12px] text-fg-muted border-b border-separator">
          Chronological posts matching hashtags you follow.{" "}
          <Link href="/settings#tags" className="text-accent hover:underline">
            Manage tags
          </Link>
        </p>
      )}
      {mode === "discover" && policyVersion && (
        <p className="px-4 py-2 text-[12px] text-fg-muted border-b border-separator">
          Deterministic policy {policyVersion}. Adjust mutual-aid share in
          Settings.{" "}
          <Link href="/settings#discover" className="text-accent hover:underline">
            Controls
          </Link>
        </p>
      )}

      {loading && (
        <div className="px-4 py-10 text-center text-fg-muted text-[14px]">
          Loading…
        </div>
      )}

      {error === "auth_required" && (
        <div className="px-4 py-10 text-center">
          <p className="text-fg-secondary mb-4">
            Sign in to see your Following timeline.
          </p>
          <Link
            href="/login"
            className="inline-flex h-11 items-center rounded-full bg-accent px-5 font-semibold text-white"
          >
            Sign in
          </Link>
        </div>
      )}

      {error === "load_failed" && (
        <div className="px-4 py-10 text-center text-danger text-[14px]">
          Could not load feed.{" "}
          <button type="button" onClick={load} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="px-4 py-10 text-center text-fg-muted text-[15px]">
          {mode === "following"
            ? dict.feed.emptyFollowing
            : mode === "discover"
              ? dict.feed.emptyDiscover
              : mode === "tags"
                ? dict.feed.emptyTags
                : "No mutual aid campaigns yet. Create one to get started."}
        </div>
      )}

      {!loading &&
        items.map((item, idx) => {
          const row = item as Record<string, unknown>;
          if (row.type === "campaign" || (!row.post && row.campaign)) {
            const c = (row.campaign ?? row) as {
              id: string;
              title: string;
              category: string;
              donationDomain?: string | null;
              totalSource: string;
              reportedTotalCents?: number | null;
              confirmedTotalCents?: number | null;
            };
            const organizer = row.organizer as
              | { handle: string; name: string }
              | null
              | undefined;
            return (
              <div
                key={`camp-${c.id}-${idx}`}
                className="border-b border-separator px-4 py-4"
              >
                <p className="text-[12px] uppercase tracking-wide text-fg-muted mb-1">
                  Mutual aid
                </p>
                <Link
                  href={`/mutual-aid/${c.id}`}
                  className="text-[17px] font-semibold hover:underline"
                >
                  {c.title}
                </Link>
                <p className="text-[14px] text-fg-secondary mt-1 capitalize">
                  {c.category}
                  {organizer ? ` · @${organizer.handle}` : ""}
                  {c.donationDomain ? ` · donates via ${c.donationDomain}` : ""}
                </p>
                <p className="text-[13px] text-fg-muted mt-2">
                  Totals: {c.totalSource.replace("_", " ")}
                  {c.totalSource === "organizer_reported" &&
                    c.reportedTotalCents != null &&
                    ` · $${(c.reportedTotalCents / 100).toFixed(0)} reported`}
                  {c.totalSource === "confirmed_provider" &&
                    c.confirmedTotalCents != null &&
                    ` · $${(c.confirmedTotalCents / 100).toFixed(0)} confirmed`}
                </p>
                {typeof row.why === "string" && (
                  <p className="text-[12px] text-fg-muted mt-2">{row.why}</p>
                )}
              </div>
            );
          }

          const post = (row.post ?? row) as PostView;
          if (!post?.id) return null;
          return (
            <PostCard
              key={post.id}
              post={{
                ...post,
                createdAt: post.createdAt,
              }}
              why={typeof row.why === "string" ? row.why : undefined}
              onChanged={load}
            />
          );
        })}
    </div>
  );
}
