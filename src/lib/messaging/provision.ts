import { createHash, randomBytes } from "node:crypto";
import { getEnv } from "@/lib/config/env";
import { getMessagingStatus } from "@/lib/messaging/matrix";

export type ProvisionedMatrixSession = {
  homeserver: string;
  userId: string;
  deviceId: string;
  accessToken: string;
};

function matrixLocalpart(userId: string): string {
  // Stable, URL-safe localpart derived from Groundwork user id.
  const digest = createHash("sha256").update(userId).digest("hex").slice(0, 24);
  return `gw_${digest}`;
}

async function synapseAdminUpsertUser(opts: {
  homeserver: string;
  adminToken: string;
  userId: string;
  password: string;
  displayName?: string;
}) {
  const res = await fetch(
    `${opts.homeserver}/_synapse/admin/v2/users/${encodeURIComponent(opts.userId)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${opts.adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        password: opts.password,
        displayname: opts.displayName || opts.userId,
        admin: false,
        deactivated: false,
      }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Matrix admin provision failed (${res.status}): ${text}`);
  }
}

async function matrixLogin(opts: {
  homeserver: string;
  userId: string;
  password: string;
}): Promise<ProvisionedMatrixSession> {
  const res = await fetch(`${opts.homeserver}/_matrix/client/v3/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "m.login.password",
      identifier: { type: "m.id.user", user: opts.userId },
      password: opts.password,
      initial_device_display_name: "Groundwork Web",
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Matrix login failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as {
    user_id: string;
    access_token: string;
    device_id: string;
  };
  return {
    homeserver: opts.homeserver,
    userId: data.user_id,
    deviceId: data.device_id,
    accessToken: data.access_token,
  };
}

async function matrixRegister(opts: {
  homeserver: string;
  username: string;
  password: string;
}): Promise<ProvisionedMatrixSession | null> {
  const res = await fetch(`${opts.homeserver}/_matrix/client/v3/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: opts.username,
      password: opts.password,
      auth: { type: "m.login.dummy" },
      initial_device_display_name: "Groundwork Web",
    }),
  });
  if (res.status === 200 || res.status === 201) {
    const data = (await res.json()) as {
      user_id: string;
      access_token: string;
      device_id: string;
    };
    return {
      homeserver: opts.homeserver,
      userId: data.user_id,
      deviceId: data.device_id,
      accessToken: data.access_token,
    };
  }
  // User may already exist — caller should login.
  return null;
}

/**
 * Provision a Matrix account for a Groundwork user and return a fresh device session.
 * Access tokens are returned to the browser only — never persisted in Groundwork DB.
 */
export async function provisionMatrixSession(opts: {
  groundworkUserId: string;
  displayName?: string;
}): Promise<{
  status: ReturnType<typeof getMessagingStatus>;
  session: ProvisionedMatrixSession | null;
  matrixUserId: string | null;
  error?: string;
}> {
  const status = getMessagingStatus();
  if (!status.available) {
    return { status, session: null, matrixUserId: null };
  }

  const env = getEnv();
  const localpart = matrixLocalpart(opts.groundworkUserId);
  const matrixUserId = `@${localpart}:${status.serverName}`;
  const password = randomBytes(24).toString("base64url");

  try {
    if (env.MATRIX_ADMIN_TOKEN) {
      await synapseAdminUpsertUser({
        homeserver: status.homeserver.replace(/\/+$/, ""),
        adminToken: env.MATRIX_ADMIN_TOKEN,
        userId: matrixUserId,
        password,
        displayName: opts.displayName,
      });
      const session = await matrixLogin({
        homeserver: status.homeserver.replace(/\/+$/, ""),
        userId: matrixUserId,
        password,
      });
      return { status, session, matrixUserId };
    }

    const registered = await matrixRegister({
      homeserver: status.homeserver.replace(/\/+$/, ""),
      username: localpart,
      password,
    });
    if (registered) {
      return { status, session: registered, matrixUserId: registered.userId };
    }

    // Open registration may be disabled and no admin token — honest failure.
    return {
      status,
      session: null,
      matrixUserId,
      error:
        "Matrix account exists or open registration is disabled. Set MATRIX_ADMIN_TOKEN so Groundwork can provision DM accounts.",
    };
  } catch (err) {
    return {
      status,
      session: null,
      matrixUserId,
      error: err instanceof Error ? err.message : "Matrix provisioning failed",
    };
  }
}

export function intendedMatrixUserId(groundworkUserId: string, serverName: string) {
  return `@${matrixLocalpart(groundworkUserId)}:${serverName}`;
}
