"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { LiveKitStatus } from "@/lib/livekit/rooms";

export function TrainingRoomClient({
  roomId,
  e2eeRequired,
  livekit,
  signedIn,
}: {
  roomId: string;
  e2eeRequired: boolean;
  livekit: LiveKitStatus;
  signedIn: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [tokenInfo, setTokenInfo] = useState<{
    url: string;
    roomName?: string | null;
  } | null>(null);

  async function join() {
    setError(null);
    if (!livekit.available) {
      setError(livekit.guidance);
      return;
    }
    // Private E2EE: if keys are missing, refuse — never silent downgrade
    const e2eeKeyPresent = !e2eeRequired
      ? true
      : Boolean(
          typeof window !== "undefined" &&
            sessionStorage.getItem(`gw-e2ee-${roomId}`),
        );

    if (e2eeRequired && !e2eeKeyPresent) {
      setError(
        "This private room requires end-to-end encryption keys on this device. Connection refused — Groundwork will not silently downgrade.",
      );
      return;
    }

    const res = await fetch(`/api/training/${roomId}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ e2eeKeyPresent }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(
        data.error?.message ??
          data.error?.guidance ??
          data.error?.reason ??
          "Join failed",
      );
      return;
    }
    setTokenInfo({ url: data.url, roomName: data.roomName });
  }

  if (!signedIn) {
    return (
      <p className="mt-4 text-[14px] text-fg-muted">
        Sign in to request a speaker queue spot or join as a listener.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <Button onClick={join}>Join session</Button>
      {error && (
        <p className="text-[13px] text-danger leading-relaxed" role="alert">
          {error}
        </p>
      )}
      {tokenInfo && (
        <div className="rounded-xl border border-success/40 bg-success/10 p-3 text-[13px]">
          <p className="font-semibold text-success">Access token issued</p>
          <p className="mt-1 text-fg-secondary">
            LiveKit URL: {tokenInfo.url}
            {tokenInfo.roomName ? ` · room ${tokenInfo.roomName}` : ""}
          </p>
          <p className="mt-2 text-fg-muted">
            Connect with livekit-client in the browser using the server-issued
            token. Host/co-host/speaker/listener roles and the request-to-speak
            queue are enforced via room permissions.
          </p>
        </div>
      )}
    </div>
  );
}
