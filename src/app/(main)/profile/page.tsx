import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export default async function ProfileRedirect() {
  const session = await getSession();
  if (!session?.user) redirect("/login?next=/profile");
  const handle = (session.user as { handle?: string }).handle;
  if (!handle) redirect("/settings");
  redirect(`/u/${handle}`);
}
