import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { reports, user } from "@/lib/db/schema";
import { ModerationActions } from "@/components/moderation/actions";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Moderation" };

export default async function ModerationPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login?next=/moderation");
  const me = await db.query.user.findFirst({
    where: eq(user.id, session.user.id),
  });
  if (!me?.isModerator && !me?.isAdmin) {
    return (
      <div className="px-4 py-10 text-center text-fg-muted">
        Moderator access required. Campaign financial review access is kept
        separate from ordinary content moderation wherever practical.
      </div>
    );
  }

  const queue = await db
    .select()
    .from(reports)
    .where(eq(reports.status, "pending"))
    .orderBy(desc(reports.createdAt))
    .limit(50);

  return (
    <div className="px-4 py-4">
      <h1 className="text-[20px] font-bold">Moderator queue</h1>
      <p className="text-[13px] text-fg-muted mt-1">
        Report volume alone must not trigger an automatic fraud label. Record
        why decisions are made. Automated tools may prioritize — not silently
        decide political legitimacy.
      </p>
      <ul className="mt-4 space-y-3">
        {queue.length === 0 && (
          <li className="text-fg-muted text-[14px]">Queue empty.</li>
        )}
        {queue.map((r) => (
          <li key={r.id} className="rounded-xl border border-separator p-3">
            <p className="text-[14px] font-medium">
              {r.targetType} · {r.reasonCode} · {r.findingState}
            </p>
            <p className="text-[13px] text-fg-secondary mt-1">
              {r.details || "No details"}
            </p>
            <p className="text-[12px] text-fg-muted mt-1">
              target {r.targetId} · {new Date(r.createdAt).toLocaleString()} ·
              status {r.status}
            </p>
            <ModerationActions reportId={r.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
