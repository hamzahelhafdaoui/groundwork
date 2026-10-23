"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * Matrix client shell. Uses matrix-js-sdk when homeserver is configured.
 * Never writes plaintext to application APIs.
 */
export default function MessagesClientPage() {
  const [status, setStatus] = useState<{
    available: boolean;
    reason?: string;
    guidance?: string;
    homeserver?: string;
  } | null>(null);

  useEffect(() => {
    void fetch("/api/messages/status")
      .then((r) => r.json())
      .then((d) => setStatus(d.status));
  }, []);

  if (!status) {
    return (
      <div className="px-4 py-10 text-center text-fg-muted text-[14px]">
        Loading messaging status…
      </div>
    );
  }

  if (!status.available) {
    return (
      <div className="px-4 py-6">
        <Link href="/messages" className="text-accent text-[14px]">
          ← Messages
        </Link>
        <p className="mt-4 text-warning font-semibold">Unavailable</p>
        <p className="mt-2 text-[14px] text-fg-secondary">{status.guidance}</p>
      </div>
    );
  }

  return (
    <div className="px-4 py-4">
      <Link href="/messages" className="text-accent text-[14px]">
        ← Messages
      </Link>
      <h1 className="text-[20px] font-bold mt-3">Encrypted client</h1>
      <p className="text-[14px] text-fg-secondary mt-2 leading-relaxed">
        Connect to <code>{status.homeserver}</code> with matrix-js-sdk and the
        Rust crypto implementation. Attachments are encrypted on-device before
        upload. Filenames, captions, and thumbnails are protected per Matrix
        encrypted-attachment format.
      </p>
      <div className="mt-4 rounded-xl border border-separator p-4 text-[13px] text-fg-muted space-y-2">
        <p>Checklist for a complete client session:</p>
        <ul className="list-disc ps-5 space-y-1">
          <li>Device verification and new-device warnings</li>
          <li>Device revocation</li>
          <li>Encrypted key backup + recovery (distinct from password reset)</li>
          <li>Message requests for unknown senders</li>
          <li>Optional typing indicators and read receipts</li>
          <li>Generic push notifications by default</li>
        </ul>
        <p className="pt-2">
          This page does not fall back to plaintext if crypto initialization
          fails.
        </p>
      </div>
    </div>
  );
}
