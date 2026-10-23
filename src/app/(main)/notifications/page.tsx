"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type Notif = {
  id: string;
  type: string;
  body: string;
  createdAt: string;
  readAt?: string | null;
  postId?: string | null;
  actor?: { handle: string; name: string; image?: string | null } | null;
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notif[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/notifications");
    if (res.status === 401) {
      setError("auth");
      return;
    }
    const data = await res.json();
    setItems(data.items ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function markRead() {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    void load();
  }

  if (error === "auth") {
    return (
      <div className="px-4 py-10 text-center">
        <p className="text-fg-secondary mb-4">Sign in to view notifications.</p>
        <Link href="/login?next=/notifications" className="text-accent">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="px-4 py-3 border-b border-separator flex items-center justify-between">
        <h1 className="text-[20px] font-bold">Notifications</h1>
        <Button size="sm" variant="secondary" onClick={markRead}>
          Mark all read
        </Button>
      </div>
      <p className="px-4 py-2 text-[12px] text-fg-muted border-b border-separator">
        Privacy-preserving text by default — message bodies and sensitive
        campaign/training details are not included in notification payloads.
      </p>
      {items.length === 0 && (
        <p className="px-4 py-10 text-center text-fg-muted">No notifications.</p>
      )}
      <ul>
        {items.map((n) => (
          <li
            key={n.id}
            className={`border-b border-separator px-4 py-3 ${
              n.readAt ? "opacity-70" : ""
            }`}
          >
            <p className="text-[15px]">
              {n.actor ? (
                <Link
                  href={`/u/${n.actor.handle}`}
                  className="font-semibold hover:underline"
                >
                  @{n.actor.handle}
                </Link>
              ) : (
                "System"
              )}{" "}
              {n.body}
            </p>
            <p className="text-[12px] text-fg-muted mt-1">
              {new Date(n.createdAt).toLocaleString()}
              {n.postId && (
                <>
                  {" · "}
                  <Link
                    href={`/posts/${n.postId}`}
                    className="text-accent hover:underline"
                  >
                    View post
                  </Link>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
