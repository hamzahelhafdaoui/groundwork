import { getSession } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { AppShell } from "@/components/layout/app-shell";
import { RightRail } from "@/components/layout/right-rail";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const cookieStore = await cookies();
  const locale = cookieStore.get("gw_locale")?.value ?? "en";
  const dict = getDictionary(locale);
  const handle =
    (session?.user as { handle?: string } | undefined)?.handle ?? null;

  return (
    <AppShell dict={dict} handle={handle} rightRail={<RightRail />}>
      {children}
    </AppShell>
  );
}
