import { DmClient } from "@/components/messages/dm-client";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Encrypted DMs",
};

/**
 * Matrix E2EE DM client shell.
 * Never writes plaintext to application APIs/DB.
 */
export default function MessagesClientPage() {
  return <DmClient />;
}
