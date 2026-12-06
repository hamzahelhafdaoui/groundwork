"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PostCard, type PostView } from "@/components/posts/post-card";

type Profile = {
  id: string;
  handle: string;
  name: string;
  image?: string | null;
  bannerUrl?: string | null;
  bio?: string | null;
  websiteUrl?: string | null;
  visibility: string;
  followStatus?: string | null;
  isSelf?: boolean;
};

export default function ProfilePage() {
  const params = useParams<{ handle: string }>();
  const handle = params.handle;
  const [tab, setTab] = useState("posts");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<unknown[]>([]);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followBusy, setFollowBusy] = useState(false);

  async function load(nextTab = tab) {
    const res = await fetch(`/api/users/${handle}?tab=${nextTab}`);
    if (!res.ok) {
      setError("not_found");
      return;
    }
    const data = await res.json();
    setProfile(data.profile);
    setItems(data.items ?? []);
    setLocked(Boolean(data.locked));
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handle]);

  async function follow() {
    if (followBusy || !profile) return;
    setFollowBusy(true);
    const previous = profile.followStatus;
    setProfile({
      ...profile,
      followStatus:
        profile.visibility === "protected" ? "pending" : "accepted",
    });
    try {
      const res = await fetch(`/api/users/${handle}/follow`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("follow_failed");
      const data = await res.json().catch(() => ({}));
      setProfile((p) =>
        p
          ? {
              ...p,
              followStatus:
                (data.status as string | undefined) ??
                (p.visibility === "protected" ? "pending" : "accepted"),
            }
          : p,
      );
    } catch {
      setProfile((p) => (p ? { ...p, followStatus: previous } : p));
    } finally {
      setFollowBusy(false);
    }
  }

  async function unfollow() {
    if (followBusy || !profile) return;
    setFollowBusy(true);
    const previous = profile.followStatus;
    setProfile({ ...profile, followStatus: null });
    try {
      const res = await fetch(`/api/users/${handle}/follow`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("unfollow_failed");
    } catch {
      setProfile((p) => (p ? { ...p, followStatus: previous } : p));
    } finally {
      setFollowBusy(false);
    }
  }

  async function block() {
    await fetch(`/api/users/${handle}/block`, { method: "POST" });
    setError("blocked");
  }

  if (error === "not_found" || error === "blocked") {
    return (
      <div className="px-4 py-10 text-center text-fg-muted">
        Profile unavailable.
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="px-4 py-10 text-center text-fg-muted">Loading…</div>
    );
  }

  const tabs = [
    "posts",
    "articles",
    "videos",
    "campaigns",
    "resources",
  ] as const;

  return (
    <div>
      <div className="h-28 bg-[#1c1c1e] relative">
        {profile.bannerUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.bannerUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="px-4 pb-3">
        <div className="-mt-8 flex items-end justify-between">
          <div className="h-16 w-16 rounded-full border-4 border-black bg-[#2c2c2e] flex items-center justify-center text-[20px] font-bold overflow-hidden">
            {profile.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.image}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              profile.name.slice(0, 1).toUpperCase()
            )}
          </div>
          <div className="flex gap-2">
            {!profile.isSelf && (
              <>
                {profile.followStatus === "accepted" ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={unfollow}
                    disabled={followBusy}
                  >
                    Following
                  </Button>
                ) : profile.followStatus === "pending" ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={unfollow}
                    disabled={followBusy}
                  >
                    Requested
                  </Button>
                ) : (
                  <Button size="sm" onClick={follow} disabled={followBusy}>
                    Follow
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={block}
                  disabled={followBusy}
                >
                  Block
                </Button>
              </>
            )}
          </div>
        </div>
        <h1 className="mt-2 text-[20px] font-bold">{profile.name}</h1>
        <p className="text-[14px] text-fg-muted">@{profile.handle}</p>
        {profile.visibility === "protected" && (
          <p className="text-[12px] text-fg-muted mt-1">Protected account</p>
        )}
        {profile.bio && (
          <p className="mt-2 text-[15px] whitespace-pre-wrap">{profile.bio}</p>
        )}
        {profile.websiteUrl && (
          <a
            href={profile.websiteUrl}
            className="text-[14px] text-accent hover:underline mt-1 inline-block"
            rel="noopener noreferrer"
            target="_blank"
          >
            {profile.websiteUrl}
          </a>
        )}
      </div>

      <div
        className="flex border-b border-separator overflow-x-auto"
        role="tablist"
      >
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={`px-4 py-3 text-[14px] capitalize shrink-0 ${
              tab === t
                ? "font-bold border-b-2 border-accent"
                : "text-fg-muted"
            }`}
            onClick={() => {
              setTab(t);
              void load(t);
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {locked && (
        <p className="px-4 py-10 text-center text-fg-muted text-[15px]">
          This account is protected. Follow to request access.
        </p>
      )}

      {!locked &&
        tab === "posts" &&
        (items as PostView[]).map((p) => <PostCard key={p.id} post={p} />)}

      {!locked &&
        tab !== "posts" &&
        (items as Array<{ id: string; title: string }>).map((item) => (
          <Link
            key={item.id}
            href={
              tab === "articles"
                ? `/articles/${item.id}`
                : tab === "videos"
                  ? `/videos/${item.id}`
                  : tab === "campaigns"
                    ? `/mutual-aid/${item.id}`
                    : `/library/${item.id}`
            }
            className="block px-4 py-3 border-b border-separator hover:bg-bg-hover"
          >
            <p className="text-[15px] font-medium">{item.title}</p>
          </Link>
        ))}
    </div>
  );
}
