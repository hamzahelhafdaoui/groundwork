import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy (draft)" };

export default function PrivacyPage() {
  return (
    <article className="px-4 py-6 article-prose">
      <h1>Privacy policy (draft for legal review)</h1>
      <p>
        This document is prepared for jurisdiction-specific legal review. It
        does not claim compliance merely because a template page exists.
      </p>
      <h2>What we collect</h2>
      <p>
        Account email (for authentication), handle, display name, optional
        profile fields, content you publish, follow/block/mute graphs, device
        session metadata, and operational logs with short retention.
      </p>
      <h2>What we do not require</h2>
      <p>
        Phone numbers, contact-book uploads, precise location, or public identity
        verification for ordinary accounts.
      </p>
      <h2>End-to-end encryption</h2>
      <p>
        Direct messages use Matrix E2EE. Ciphertext is not copied into the
        application database. The service cannot read message bodies.
      </p>
      <h2>Recommendations</h2>
      <p>
        Discover ranking never uses decrypted private messages, private files,
        contact books, or inferred political dossiers.
      </p>
    </article>
  );
}
