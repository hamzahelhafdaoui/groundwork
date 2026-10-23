"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PostCard, type PostView } from "@/components/posts/post-card";

export default function BookmarksPage() {
  const [items, setItems] = useState<Array<{ id: string; post?: PostView }>>(
    [],
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/bookmarks")
      .then(async (res) => {
        if (res.status === 401) {
          setError("auth");
          return;
        }
        const data = await res.json();
        setItems(data.items ?? []);
      })
      .catch(() => setError("load"));
  }, []);

  if (error === "auth") {
    return (
      <div className="px-4 py-10 text-center">
        <Link href="/login?next=/bookmarks" className="text-accent">
          Sign in to view bookmarks
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator">
        <h1 className="text-[20px] font-bold">Bookmarks</h1>
        <p className="text-[14px] text-fg-secondary mt-1">Private to you.</p>
      </div>
      {items.length === 0 && (
        <p className="px-4 py-10 text-center text-fg-muted">No bookmarks yet.</p>
      )}
      {items.map((b) =>
        b.post ? <PostCard key={b.id} post={b.post} /> : null,
      )}
    </div>
  );
}
