import { Composer } from "@/components/compose/composer";
import { getSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Compose" };

export default async function ComposePage() {
  const session = await getSession();
  if (!session?.user) redirect("/login?next=/compose");
  return (
    <div>
      <div className="px-4 py-3 border-b border-separator">
        <h1 className="text-[20px] font-bold">Compose</h1>
      </div>
      <Composer />
    </div>
  );
}
