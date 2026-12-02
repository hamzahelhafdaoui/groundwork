"use client";

import {
  ClientEvent,
  EventType,
  MatrixClient,
  MsgType,
  Preset,
  SyncState,
  Visibility,
  createClient,
} from "matrix-js-sdk";

export type MatrixDeviceSession = {
  homeserver: string;
  userId: string;
  deviceId: string;
  accessToken: string;
};

export type DmThread = {
  roomId: string;
  name: string;
  lastMessage: string;
  lastTs: number;
  encrypted: boolean;
  unread: number;
};

export type DmMessage = {
  id: string;
  sender: string;
  body: string;
  ts: number;
  mine: boolean;
  encrypted: boolean;
  pending: boolean;
};

const SESSION_KEY = "groundwork.matrix.deviceSession";

export function loadStoredMatrixSession(): MatrixDeviceSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MatrixDeviceSession;
    if (!parsed.homeserver || !parsed.userId || !parsed.deviceId || !parsed.accessToken) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveMatrixSession(session: MatrixDeviceSession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearMatrixSession() {
  localStorage.removeItem(SESSION_KEY);
}

export async function startMatrixClient(
  session: MatrixDeviceSession,
): Promise<MatrixClient> {
  const client = createClient({
    baseUrl: session.homeserver,
    userId: session.userId,
    deviceId: session.deviceId,
    accessToken: session.accessToken,
    timelineSupport: true,
  });

  await client.initRustCrypto();

  await new Promise<void>((resolve, reject) => {
    const onSync = (state: SyncState) => {
      if (state === SyncState.Prepared) {
        client.removeListener(ClientEvent.Sync, onSync);
        resolve();
      } else if (state === SyncState.Error) {
        client.removeListener(ClientEvent.Sync, onSync);
        reject(new Error("Matrix sync failed"));
      }
    };
    client.on(ClientEvent.Sync, onSync);
    client.startClient({ initialSyncLimit: 30 }).catch(reject);
  });

  const crypto = client.getCrypto();
  if (crypto) {
    try {
      await crypto.bootstrapSecretStorage({
        createSecretStorageKey: async () => crypto.createRecoveryKeyFromPassphrase(),
      });
    } catch {
      // Continue; DMs still encrypt per-room without full secret-storage UX.
    }
  }

  return client;
}

function isDirectRoom(client: MatrixClient, roomId: string): boolean {
  const directEvent = client.getAccountData(EventType.Direct);
  const content = directEvent?.getContent() as Record<string, string[]> | undefined;
  if (content) {
    for (const rooms of Object.values(content)) {
      if (rooms?.includes(roomId)) return true;
    }
  }
  const room = client.getRoom(roomId);
  if (!room) return false;
  // Fallback: 1:1 private rooms with encryption count as DMs.
  return room.getJoinedMemberCount() <= 2;
}

export async function listDmThreads(client: MatrixClient): Promise<DmThread[]> {
  const crypto = client.getCrypto();
  const rooms = client
    .getRooms()
    .filter((room) => room.getMyMembership() === "join" || room.getMyMembership() === "invite")
    .filter((room) => isDirectRoom(client, room.roomId));

  const threads = await Promise.all(
    rooms.map(async (room) => {
      const events = room.getLiveTimeline().getEvents();
      let pending: ReturnType<typeof room.getPendingEvents> = [];
      try {
        pending = room.getPendingEvents();
      } catch {
        pending = [];
      }
      const last = [...events, ...pending].reverse().find((event) => {
        const type = event.getType();
        return type === EventType.RoomMessage || type === EventType.RoomMessageEncrypted;
      });
      const clear = last?.getClearContent?.() ?? last?.getContent();
      const body =
        typeof clear?.body === "string" && clear.body
          ? clear.body
          : last
            ? "Encrypted message"
            : "No messages yet";
      return {
        roomId: room.roomId,
        name: room.name || room.roomId,
        lastMessage: body,
        lastTs: last?.getTs() || room.getLastActiveTimestamp() || 0,
        encrypted: crypto ? await crypto.isEncryptionEnabledInRoom(room.roomId) : false,
        unread: room.getUnreadNotificationCount() || 0,
      } satisfies DmThread;
    }),
  );

  return threads.sort((a, b) => b.lastTs - a.lastTs);
}

export function readDmMessages(client: MatrixClient, roomId: string): DmMessage[] {
  const room = client.getRoom(roomId);
  if (!room) return [];
  const myId = client.getUserId();
  return room
    .getLiveTimeline()
    .getEvents()
    .filter((event) => {
      const type = event.getType();
      return type === EventType.RoomMessage || type === EventType.RoomMessageEncrypted;
    })
    .map((event) => {
      const clear = event.getClearContent?.() ?? event.getContent();
      return {
        id: event.getId() || `${event.getTxnId()}-${event.getTs()}`,
        sender: event.getSender() || "unknown",
        body:
          typeof clear?.body === "string"
            ? clear.body
            : event.isDecryptionFailure()
              ? "Unable to decrypt"
              : "Encrypted message",
        ts: event.getTs(),
        mine: event.getSender() === myId,
        encrypted:
          event.getType() === EventType.RoomMessageEncrypted ||
          Boolean(event.getWireContent?.()?.algorithm),
        pending: event.isSending(),
      } satisfies DmMessage;
    });
}

export async function startEncryptedDm(
  client: MatrixClient,
  targetUserId: string,
): Promise<string> {
  const { room_id: roomId } = await client.createRoom({
    preset: Preset.PrivateChat,
    visibility: Visibility.Private,
    invite: [targetUserId],
    is_direct: true,
    initial_state: [
      {
        type: EventType.RoomEncryption,
        state_key: "",
        content: { algorithm: "m.megolm.v1.aes-sha2" },
      },
    ],
  });

  // Keep m.direct account data in sync for DM filtering.
  const existing = client.getAccountData(EventType.Direct)?.getContent() as
    | Record<string, string[]>
    | undefined;
  const next: Record<string, string[]> = { ...(existing || {}) };
  const list = new Set(next[targetUserId] || []);
  list.add(roomId);
  next[targetUserId] = [...list];
  await client.setAccountData(EventType.Direct, next);

  return roomId;
}

export async function sendDm(client: MatrixClient, roomId: string, body: string) {
  await client.sendMessage(roomId, { msgtype: MsgType.Text, body });
}

export function subscribeDms(client: MatrixClient, onChange: () => void) {
  const handler = () => onChange();
  client.on(ClientEvent.Sync, handler);
  return () => client.removeListener(ClientEvent.Sync, handler);
}
