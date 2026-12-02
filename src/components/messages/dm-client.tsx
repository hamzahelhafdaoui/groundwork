"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { MatrixClient } from "matrix-js-sdk";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  clearMatrixSession,
  listDmThreads,
  loadStoredMatrixSession,
  readDmMessages,
  saveMatrixSession,
  sendDm,
  startEncryptedDm,
  startMatrixClient,
  subscribeDms,
  type DmMessage,
  type DmThread,
  type MatrixDeviceSession,
} from "@/lib/messaging/browser-client";

type StatusPayload = {
  status:
    | { available: true; homeserver: string; serverName: string }
    | { available: false; reason?: string; guidance?: string };
  profile?: { matrixUserId?: string | null } | null;
};

export function DmClient() {
  const [bootError, setBootError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const [client, setClient] = useState<MatrixClient | null>(null);
  const [matrixUserId, setMatrixUserId] = useState<string | null>(null);
  const [threads, setThreads] = useState<DmThread[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [handleQuery, setHandleQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const selected = useMemo(
    () => threads.find((t) => t.roomId === selectedRoomId) || null,
    [threads, selectedRoomId],
  );

  const refresh = useCallback(async (matrixClient: MatrixClient) => {
    const next = await listDmThreads(matrixClient);
    setThreads(next);
    if (selectedRoomId) {
      setMessages(readDmMessages(matrixClient, selectedRoomId));
    }
  }, [selectedRoomId]);

  useEffect(() => {
    let cancelled = false;
    let matrixClient: MatrixClient | null = null;

    (async () => {
      try {
        const statusRes = await fetch("/api/messages/status");
        const statusJson = (await statusRes.json()) as StatusPayload;
        if (!statusJson.status.available) {
          if (!cancelled) {
            setUnavailable(
              statusJson.status.guidance ||
                "Encrypted DMs are unavailable until a Matrix homeserver is configured.",
            );
          }
          return;
        }

        let device = loadStoredMatrixSession();
        if (!device || device.homeserver !== statusJson.status.homeserver) {
          const sessionRes = await fetch("/api/messages/session", { method: "POST" });
          const sessionJson = await sessionRes.json();
          if (!sessionRes.ok || !sessionJson.session) {
            throw new Error(sessionJson.error || "Could not open a Matrix DM session");
          }
          device = sessionJson.session as MatrixDeviceSession;
          saveMatrixSession(device);
        }

        matrixClient = await startMatrixClient(device);
        if (cancelled) {
          matrixClient.stopClient();
          return;
        }
        setClient(matrixClient);
        setMatrixUserId(device.userId);
        await refresh(matrixClient);
      } catch (err) {
        if (!cancelled) {
          clearMatrixSession();
          setBootError(err instanceof Error ? err.message : "Failed to start encrypted DMs");
        }
      }
    })();

    return () => {
      cancelled = true;
      matrixClient?.stopClient();
    };
  }, [refresh]);

  useEffect(() => {
    if (!client) return;
    const unsubscribe = subscribeDms(client, () => {
      void refresh(client);
    });
    return () => {
      unsubscribe();
    };
  }, [client, refresh]);

  useEffect(() => {
    if (!client || !selectedRoomId) {
      setMessages([]);
      return;
    }
    setMessages(readDmMessages(client, selectedRoomId));
  }, [client, selectedRoomId]);

  async function handleStartDm(event: FormEvent) {
    event.preventDefault();
    if (!client || !handleQuery.trim()) return;
    setBusy(true);
    setActionError(null);
    try {
      const lookup = await fetch(
        `/api/messages/lookup?handle=${encodeURIComponent(handleQuery.trim())}`,
      );
      const data = await lookup.json();
      if (!lookup.ok || !data.matrixUserId) {
        throw new Error("No Groundwork user found with that handle");
      }
      const roomId = await startEncryptedDm(client, data.matrixUserId);
      setSelectedRoomId(roomId);
      setHandleQuery("");
      await refresh(client);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not start DM");
    } finally {
      setBusy(false);
    }
  }

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    if (!client || !selectedRoomId || !draft.trim()) return;
    setBusy(true);
    setActionError(null);
    try {
      await sendDm(client, selectedRoomId, draft.trim());
      setDraft("");
      await refresh(client);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setBusy(false);
    }
  }

  if (unavailable) {
    return (
      <div className="px-4 py-6">
        <Link href="/messages" className="text-accent text-[14px]">
          ← Messages
        </Link>
        <p className="mt-4 text-warning font-semibold">Unavailable</p>
        <p className="mt-2 text-[14px] text-fg-secondary">{unavailable}</p>
      </div>
    );
  }

  if (bootError) {
    return (
      <div className="px-4 py-6">
        <Link href="/messages" className="text-accent text-[14px]">
          ← Messages
        </Link>
        <p className="mt-4 text-danger font-semibold">Could not open encrypted DMs</p>
        <p className="mt-2 text-[14px] text-fg-secondary">{bootError}</p>
        <Button
          className="mt-4"
          variant="secondary"
          onClick={() => {
            clearMatrixSession();
            window.location.reload();
          }}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="px-4 py-10 text-center text-fg-muted text-[14px]">
        Opening encrypted DM session…
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100dvh-var(--nav-height))] flex-col md:flex-row">
      <aside className="md:w-[320px] border-b md:border-b-0 md:border-r border-separator flex flex-col min-h-0">
        <div className="px-4 py-3 border-b border-separator">
          <Link href="/messages" className="text-accent text-[13px]">
            ← Messages
          </Link>
          <h1 className="text-[18px] font-bold mt-2">Direct messages</h1>
          <p className="text-[12px] text-fg-muted mt-1 break-all">{matrixUserId}</p>
          <p className="text-[12px] text-success mt-1">Megolm E2EE on by default</p>
        </div>

        <form onSubmit={handleStartDm} className="p-3 border-b border-separator space-y-2">
          <Input
            value={handleQuery}
            onChange={(e) => setHandleQuery(e.target.value)}
            placeholder="Start DM by Groundwork handle"
            aria-label="Groundwork handle"
          />
          <Button type="submit" size="sm" disabled={busy || !handleQuery.trim()} className="w-full">
            New encrypted DM
          </Button>
        </form>

        <ul className="overflow-auto flex-1">
          {threads.length === 0 ? (
            <li className="px-4 py-6 text-[13px] text-fg-muted">
              No DMs yet. Start one with a Groundwork handle.
            </li>
          ) : (
            threads.map((thread) => (
              <li key={thread.roomId}>
                <button
                  type="button"
                  onClick={() => setSelectedRoomId(thread.roomId)}
                  className={`w-full text-left px-4 py-3 border-b border-separator hover:bg-bg-hover ${
                    selectedRoomId === thread.roomId ? "bg-bg-hover" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[14px] truncate">{thread.name}</span>
                    {thread.encrypted ? (
                      <span className="text-[10px] uppercase tracking-wide text-success">E2EE</span>
                    ) : null}
                  </div>
                  <p className="text-[12px] text-fg-muted truncate mt-1">{thread.lastMessage}</p>
                </button>
              </li>
            ))
          )}
        </ul>
      </aside>

      <section className="flex-1 flex flex-col min-h-0">
        {!selected ? (
          <div className="flex-1 grid place-content-center px-6 text-center">
            <p className="text-[16px] font-semibold">Pick a DM</p>
            <p className="text-[13px] text-fg-secondary mt-2 max-w-sm">
              Groundwork keeps ciphertext on the Matrix homeserver and never copies plaintext into
              the app database.
            </p>
          </div>
        ) : (
          <>
            <header className="px-4 py-3 border-b border-separator">
              <h2 className="text-[16px] font-semibold">{selected.name}</h2>
              <p className="text-[12px] text-success">
                {selected.encrypted
                  ? "End-to-end encrypted DM"
                  : "Warning: this thread is not encrypted"}
              </p>
            </header>

            <div className="flex-1 overflow-auto px-4 py-3 space-y-3">
              {messages.map((message) => (
                <article
                  key={message.id}
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-[14px] ${
                    message.mine
                      ? "ml-auto bg-accent text-white"
                      : "bg-[#1c1c1e] text-fg border border-separator"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{message.body}</p>
                  <footer className="mt-1 text-[11px] opacity-70 flex gap-2">
                    <time>
                      {new Date(message.ts).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                    {message.encrypted ? <span>encrypted</span> : null}
                  </footer>
                </article>
              ))}
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-separator flex gap-2 items-center"
            >
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write an encrypted message…"
                disabled={busy}
              />
              <Button type="submit" disabled={busy || !draft.trim()}>
                Send
              </Button>
            </form>
          </>
        )}

        {actionError ? (
          <p className="px-4 py-2 text-[13px] text-danger border-t border-separator">{actionError}</p>
        ) : null}
      </section>
    </div>
  );
}
