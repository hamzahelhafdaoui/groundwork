import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import {
  getMessagingStatus,
  getOrCreateMessagingProfile,
  MESSAGING_SECURITY_NOTICES,
} from "@/lib/messaging/matrix";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login?next=/messages");

  const status = getMessagingStatus();
  const { profile } = await getOrCreateMessagingProfile(session.user.id);

  return (
    <div className="px-4 py-4">
      <h1 className="text-[20px] font-bold">Messages</h1>
      <p className="text-[14px] text-fg-secondary mt-1">
        One-to-one and small-group messaging with end-to-end encryption enabled
        by default via Matrix.
      </p>

      {!status.available ? (
        <div className="mt-6 rounded-xl border border-warning/40 bg-warning/10 p-4">
          <p className="font-semibold text-warning">Messaging unavailable</p>
          <p className="mt-2 text-[14px] text-fg-secondary leading-relaxed">
            {status.guidance}
          </p>
          <p className="mt-3 text-[13px] text-fg-muted">
            Groundwork will not invent a custom ratchet or store plaintext DMs
            in the application database. This is an honest unavailable state —
            not a simulated inbox.
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-separator p-4 space-y-2">
          <p className="text-[14px]">
            Homeserver: <code>{status.homeserver}</code>
          </p>
          <p className="text-[14px]">
            Matrix user: <code>{profile?.matrixUserId}</code>
          </p>
          <p className="text-[13px] text-fg-muted">
            Device provisioning and Rust crypto run in the client SDK. Message
            search stays on-device over locally decrypted content.
          </p>
          <Link
            href="/messages/client"
            className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-white mt-2"
          >
            Open encrypted client
          </Link>
        </div>
      )}

      <section className="mt-8">
        <h2 className="text-[16px] font-semibold">Security notices</h2>
        <ul className="mt-2 space-y-2 text-[13px] text-fg-secondary leading-relaxed list-disc ps-5">
          {MESSAGING_SECURITY_NOTICES.residualRisks.map((r) => (
            <li key={r}>{r}</li>
          ))}
          <li>{MESSAGING_SECURITY_NOTICES.pushDefault}</li>
          <li>{MESSAGING_SECURITY_NOTICES.reporting}</li>
        </ul>
      </section>
    </div>
  );
}
