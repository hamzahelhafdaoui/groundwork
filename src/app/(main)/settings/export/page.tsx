import type { Metadata } from "next";

export const metadata: Metadata = { title: "Data export" };

export default function ExportPage() {
  return (
    <div className="px-4 py-4 space-y-3">
      <h1 className="text-[20px] font-bold">Data export</h1>
      <p className="text-[14px] text-fg-secondary leading-relaxed">
        Exports respect content ownership and confidentiality. Decrypted DM
        exports, where supported, are generated on the client — the server
        cannot decrypt your messages.
      </p>
      <p className="text-[13px] text-fg-muted leading-relaxed">
        Request a structured export of your public posts, articles, campaigns,
        and account metadata via the API once authenticated. Private encrypted
        message bodies are never included from the server.
      </p>
    </div>
  );
}
