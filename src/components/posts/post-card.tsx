"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Share,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatDistanceToNow } from "date-fns";
import { useToggleMutationQueue } from "@/lib/hooks/use-toggle-mutation-queue";

export type PollView = {
  id: string;
  question: string;
  closed: boolean;
  answers: Array<{
    id: string;
    answer: string;
    voteCount: number;
    position: number;
  }>;
  participationCount: number;
  myVote: string | null;
};

export type PostView = {
  id: string;
  text: string;
  createdAt: string | Date;
  likeCount: number;
  replyCount: number;
  repostCount: number;
  bookmarkCount?: number;
  contentWarning?: string | null;
  likedByViewer?: boolean;
  repostedByViewer?: boolean;
  bookmarkedByViewer?: boolean;
  isRepost?: boolean;
  quoteOfId?: string | null;
  author: {
    id: string;
    handle: string;
    name: string;
    image?: string | null;
  };
  media?: Array<{
    id: string;
    storageKey: string;
    altText?: string | null;
  }>;
  articleId?: string | null;
  videoId?: string | null;
  campaignId?: string | null;
  pdfId?: string | null;
  poll?: PollView | null;
  linkPreview?: {
    url: string;
    title?: string;
    description?: string;
    imageUrl?: string;
    domain?: string;
  } | null;
};

type LikeState = { liked: boolean; likeCount: number };
type RepostState = { reposted: boolean; repostCount: number };
type BookmarkState = { bookmarked: boolean };

export function PostCard({
  post,
  why,
  onChanged,
}: {
  post: PostView;
  why?: string;
  onChanged?: () => void;
}) {
  const [liked, setLiked] = useState(Boolean(post.likedByViewer));
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [reposted, setReposted] = useState(Boolean(post.repostedByViewer));
  const [repostCount, setRepostCount] = useState(post.repostCount);
  const [bookmarked, setBookmarked] = useState(Boolean(post.bookmarkedByViewer));
  const [cwRevealed, setCwRevealed] = useState(!post.contentWarning);
  const [whyOpen, setWhyOpen] = useState(false);
  const [whyText, setWhyText] = useState(why ?? "");
  const [poll, setPoll] = useState(post.poll ?? null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [shareHint, setShareHint] = useState<string | null>(null);
  const [syncedFrom, setSyncedFrom] = useState({
    id: post.id,
    likedByViewer: Boolean(post.likedByViewer),
    likeCount: post.likeCount,
    repostedByViewer: Boolean(post.repostedByViewer),
    repostCount: post.repostCount,
    bookmarkedByViewer: Boolean(post.bookmarkedByViewer),
    pollId: post.poll?.id ?? null,
  });

  // Align local optimistic state when the parent feeds a newer server snapshot
  if (
    post.id !== syncedFrom.id ||
    Boolean(post.likedByViewer) !== syncedFrom.likedByViewer ||
    post.likeCount !== syncedFrom.likeCount ||
    Boolean(post.repostedByViewer) !== syncedFrom.repostedByViewer ||
    post.repostCount !== syncedFrom.repostCount ||
    Boolean(post.bookmarkedByViewer) !== syncedFrom.bookmarkedByViewer ||
    (post.poll?.id ?? null) !== syncedFrom.pollId
  ) {
    setSyncedFrom({
      id: post.id,
      likedByViewer: Boolean(post.likedByViewer),
      likeCount: post.likeCount,
      repostedByViewer: Boolean(post.repostedByViewer),
      repostCount: post.repostCount,
      bookmarkedByViewer: Boolean(post.bookmarkedByViewer),
      pollId: post.poll?.id ?? null,
    });
    setLiked(Boolean(post.likedByViewer));
    setLikeCount(post.likeCount);
    setReposted(Boolean(post.repostedByViewer));
    setRepostCount(post.repostCount);
    setBookmarked(Boolean(post.bookmarkedByViewer));
    setPoll(post.poll ?? null);
  }

  const queueLike = useToggleMutationQueue<LikeState>({
    initialState: { liked, likeCount },
    runMutation: async (_prev, nextIsOn) => {
      const res = await fetch(`/api/posts/${post.id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ liked: nextIsOn }),
      });
      if (!res.ok) throw new Error("like_failed");
      const data = (await res.json()) as LikeState;
      return { liked: data.liked, likeCount: data.likeCount };
    },
    onSuccess: (final) => {
      setLiked(final.liked);
      setLikeCount(final.likeCount);
    },
  });

  const queueRepost = useToggleMutationQueue<RepostState>({
    initialState: { reposted, repostCount },
    runMutation: async (_prev, nextIsOn) => {
      const res = await fetch(`/api/posts/${post.id}/repost`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reposted: nextIsOn }),
      });
      if (!res.ok) throw new Error("repost_failed");
      const data = (await res.json()) as RepostState;
      return { reposted: data.reposted, repostCount: data.repostCount };
    },
    onSuccess: (final) => {
      setReposted(final.reposted);
      setRepostCount(final.repostCount);
    },
  });

  const queueBookmark = useToggleMutationQueue<BookmarkState>({
    initialState: { bookmarked },
    runMutation: async (_prev, nextIsOn) => {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id, bookmarked: nextIsOn }),
      });
      if (!res.ok) throw new Error("bookmark_failed");
      const data = (await res.json()) as { bookmarked: boolean };
      return { bookmarked: data.bookmarked };
    },
    onSuccess: (final) => {
      setBookmarked(final.bookmarked);
    },
  });

  async function toggleLike() {
    setActionError(null);
    const next = !liked;
    setLiked(next);
    setLikeCount((c) => Math.max(0, c + (next ? 1 : -1)));
    try {
      await queueLike(next);
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setLiked(!next);
      setLikeCount((c) => Math.max(0, c + (next ? -1 : 1)));
      setActionError("Couldn’t update like");
    }
  }

  async function toggleRepost() {
    setActionError(null);
    const next = !reposted;
    setReposted(next);
    setRepostCount((c) => Math.max(0, c + (next ? 1 : -1)));
    try {
      await queueRepost(next);
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setReposted(!next);
      setRepostCount((c) => Math.max(0, c + (next ? -1 : 1)));
      setActionError("Couldn’t update repost");
    }
  }

  async function toggleBookmark() {
    setActionError(null);
    const next = !bookmarked;
    setBookmarked(next);
    try {
      await queueBookmark(next);
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setBookmarked(!next);
      setActionError("Couldn’t update bookmark");
    }
  }

  async function showWhy() {
    if (whyText) {
      setWhyOpen((v) => !v);
      return;
    }
    const res = await fetch("/api/discover/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entityType: "post",
        entityId: post.id,
        action: "why",
        authorId: post.author.id,
        isCampaignRelated: Boolean(post.campaignId),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setWhyText(data.explanation);
      setWhyOpen(true);
    }
  }

  async function showLess() {
    await fetch("/api/discover/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entityType: "post",
        entityId: post.id,
        action: "show_less",
        authorId: post.author.id,
      }),
    });
    onChanged?.();
  }

  async function sharePost() {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/posts/${post.id}`
        : `/posts/${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${post.author.name} on Groundwork`,
          text: post.text?.slice(0, 140) || undefined,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareHint("Link copied");
      window.setTimeout(() => setShareHint(null), 1500);
    } catch {
      setShareHint(null);
    }
  }

  const created =
    typeof post.createdAt === "string"
      ? new Date(post.createdAt)
      : post.createdAt;

  return (
    <article className="border-b border-separator px-4 py-3 hover:bg-bg-hover/40 transition-colors animate-fade-up">
      <div className="flex gap-3">
        <Link
          href={`/u/${post.author.handle}`}
          className="shrink-0 h-10 w-10 rounded-full bg-[#1c1c1e] flex items-center justify-center text-[14px] font-semibold overflow-hidden"
          aria-label={`${post.author.name} profile`}
        >
          {post.author.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.author.image}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            post.author.name.slice(0, 1).toUpperCase()
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <Link
              href={`/u/${post.author.handle}`}
              className="font-semibold text-[15px] hover:underline"
            >
              {post.author.name}
            </Link>
            <span className="text-fg-muted text-[14px]">
              @{post.author.handle}
            </span>
            <span className="text-fg-muted text-[14px]">·</span>
            <time
              className="text-fg-muted text-[14px]"
              dateTime={created.toISOString()}
            >
              {formatDistanceToNow(created, { addSuffix: true })}
            </time>
          </div>

          {post.contentWarning && !cwRevealed ? (
            <button
              type="button"
              onClick={() => setCwRevealed(true)}
              className="mt-2 w-full rounded-xl border border-separator px-3 py-3 text-start text-[14px] hover:bg-bg-hover"
            >
              Content warning: {post.contentWarning} — tap to reveal
            </button>
          ) : (
            <>
              {post.text && (
                <p className="feed-text mt-1 whitespace-pre-wrap break-words">
                  {post.text}
                </p>
              )}
              {post.media && post.media.length > 0 && (
                <div
                  className={cn(
                    "mt-2 grid gap-1 rounded-2xl overflow-hidden border border-separator",
                    post.media.length === 1 ? "grid-cols-1" : "grid-cols-2",
                  )}
                >
                  {post.media.map((m) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={m.id}
                      src={`/api/media/${encodeURIComponent(m.storageKey)}`}
                      alt={m.altText || ""}
                      className="w-full max-h-80 object-cover"
                    />
                  ))}
                </div>
              )}
              {poll && (
                <div className="mt-3 space-y-2">
                  <p className="text-[15px] font-medium">{poll.question}</p>
                  {poll.answers.map((a) => {
                    const pct =
                      poll.participationCount > 0
                        ? Math.round(
                            (a.voteCount / poll.participationCount) * 100,
                          )
                        : 0;
                    const voted = poll.myVote === a.id;
                    const showResults = Boolean(poll.myVote) || poll.closed;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        disabled={Boolean(poll.myVote) || poll.closed}
                        onClick={async () => {
                          const res = await fetch("/api/polls/vote", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              pollId: poll.id,
                              answerId: a.id,
                            }),
                          });
                          if (!res.ok) return;
                          const data = await res.json();
                          setPoll(data.poll);
                        }}
                        className={cn(
                          "relative w-full overflow-hidden rounded-xl border px-3 py-2.5 text-start text-[14px]",
                          voted
                            ? "border-accent"
                            : "border-separator hover:bg-bg-hover",
                          poll.closed || poll.myVote
                            ? "cursor-default"
                            : "cursor-pointer",
                        )}
                      >
                        {showResults && (
                          <span
                            className="absolute inset-y-0 start-0 bg-accent/15"
                            style={{ width: `${pct}%` }}
                            aria-hidden
                          />
                        )}
                        <span className="relative flex justify-between gap-2">
                          <span>{a.answer}</span>
                          {showResults && (
                            <span className="tabular-nums text-fg-muted">
                              {pct}%
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                  <p className="text-[12px] text-fg-muted">
                    {poll.participationCount} vote
                    {poll.participationCount === 1 ? "" : "s"}
                    {poll.closed ? " · closed" : ""}
                  </p>
                </div>
              )}
              {post.linkPreview?.url && (
                <a
                  href={post.linkPreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block rounded-2xl border border-separator overflow-hidden hover:bg-bg-hover"
                >
                  {post.linkPreview.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.linkPreview.imageUrl}
                      alt=""
                      className="w-full max-h-44 object-cover"
                    />
                  )}
                  <div className="px-3 py-2">
                    <p className="text-[12px] text-fg-muted">
                      {post.linkPreview.domain}
                    </p>
                    {post.linkPreview.title && (
                      <p className="text-[14px] font-medium mt-0.5 line-clamp-2">
                        {post.linkPreview.title}
                      </p>
                    )}
                    {post.linkPreview.description && (
                      <p className="text-[13px] text-fg-secondary mt-0.5 line-clamp-2">
                        {post.linkPreview.description}
                      </p>
                    )}
                  </div>
                </a>
              )}
              {post.articleId && (
                <Link
                  href={`/articles/${post.articleId}`}
                  className="mt-2 block rounded-2xl border border-separator p-3 hover:bg-bg-hover"
                >
                  <p className="text-[13px] text-fg-muted">Article</p>
                  <p className="text-[15px] font-medium">Open essay</p>
                </Link>
              )}
              {post.campaignId && (
                <Link
                  href={`/mutual-aid/${post.campaignId}`}
                  className="mt-2 block rounded-2xl border border-separator p-3 hover:bg-bg-hover"
                >
                  <p className="text-[13px] text-fg-muted">Mutual aid</p>
                  <p className="text-[15px] font-medium">View campaign</p>
                </Link>
              )}
              {post.videoId && (
                <Link
                  href={`/videos/${post.videoId}`}
                  className="mt-2 block rounded-2xl border border-separator p-3 hover:bg-bg-hover"
                >
                  <p className="text-[13px] text-fg-muted">Video</p>
                  <p className="text-[15px] font-medium">Watch</p>
                </Link>
              )}
              {post.pdfId && (
                <Link
                  href={`/library/${post.pdfId}`}
                  className="mt-2 block rounded-2xl border border-separator p-3 hover:bg-bg-hover"
                >
                  <p className="text-[13px] text-fg-muted">PDF Library</p>
                  <p className="text-[15px] font-medium">Open document</p>
                </Link>
              )}
            </>
          )}

          <div className="mt-2 flex items-center justify-between max-w-md text-fg-muted">
            <Link
              href={`/posts/${post.id}`}
              className="flex items-center gap-1.5 touch-target hover:text-accent"
              aria-label={`${post.replyCount} replies`}
            >
              <MessageCircle className="h-[18px] w-[18px]" />
              <span className="text-[13px]">{post.replyCount || ""}</span>
            </Link>
            <button
              type="button"
              onClick={toggleRepost}
              className={cn(
                "flex items-center gap-1.5 touch-target hover:text-success",
                reposted && "text-success",
              )}
              aria-label={reposted ? "Undo repost" : "Repost"}
              aria-pressed={reposted}
            >
              <Repeat2 className="h-[18px] w-[18px]" />
              <span className="text-[13px]">{repostCount || ""}</span>
            </button>
            <button
              type="button"
              onClick={toggleLike}
              className={cn(
                "flex items-center gap-1.5 touch-target hover:text-danger",
                liked && "text-danger",
              )}
              aria-label={liked ? "Unlike" : "Like"}
              aria-pressed={liked}
            >
              <Heart
                className="h-[18px] w-[18px]"
                fill={liked ? "currentColor" : "none"}
              />
              <span className="text-[13px]">{likeCount || ""}</span>
            </button>
            <button
              type="button"
              onClick={toggleBookmark}
              className={cn(
                "touch-target hover:text-accent",
                bookmarked && "text-accent",
              )}
              aria-label={bookmarked ? "Remove bookmark" : "Bookmark"}
              aria-pressed={bookmarked}
            >
              <Bookmark
                className="h-[18px] w-[18px]"
                fill={bookmarked ? "currentColor" : "none"}
              />
            </button>
            <button
              type="button"
              onClick={showWhy}
              className="touch-target hover:text-fg"
              aria-label="More"
            >
              <MoreHorizontal className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={sharePost}
              className="touch-target hover:text-accent"
              aria-label="Share"
            >
              <Share className="h-[18px] w-[18px]" />
            </button>
          </div>

          {(actionError || shareHint) && (
            <p
              className={cn(
                "mt-2 text-[12px]",
                actionError ? "text-danger" : "text-fg-muted",
              )}
              role="status"
            >
              {actionError ?? shareHint}
            </p>
          )}

          {whyOpen && whyText && (
            <div className="mt-2 rounded-xl border border-separator p-3 text-[13px] text-fg-secondary leading-relaxed">
              <p className="font-medium text-fg mb-1">Why am I seeing this?</p>
              <p>{whyText}</p>
              <button
                type="button"
                onClick={showLess}
                className="mt-2 text-accent hover:underline"
              >
                Show less of this
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
