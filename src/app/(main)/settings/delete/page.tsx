import type { Metadata } from "next";

export const metadata: Metadata = { title: "Delete account" };

export default function DeleteAccountPage() {
  return (
    <div className="px-4 py-4 space-y-3">
      <h1 className="text-[20px] font-bold">Delete account</h1>
      <p className="text-[14px] text-fg-secondary leading-relaxed">
        Account deletion removes profile and content from the primary database
        and search indexes according to documented retention. Object storage
        objects are queued for deletion. Backups age out on the backup schedule.
        Previously downloaded copies on other devices cannot be erased by the
        service.
      </p>
      <p className="text-[13px] text-fg-muted">
        See docs/DELETION.md for exact behavior. Do not treat this page as a
        legal guarantee beyond what the architecture can deliver.
      </p>
    </div>
  );
}
