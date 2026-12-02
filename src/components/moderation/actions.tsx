"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ModerationActions({ reportId }: { reportId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "dismiss" | "hold" | "remove") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/moderation/${reportId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "failed");
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <Button
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={() => act("dismiss")}
      >
        Dismiss
      </Button>
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => act("hold")}>
        Hold
      </Button>
      <Button size="sm" disabled={busy} onClick={() => act("remove")}>
        Remove
      </Button>
      {error && <p className="w-full text-[12px] text-danger">{error}</p>}
    </div>
  );
}
