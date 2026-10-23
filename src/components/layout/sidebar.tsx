"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PenSquare } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { desktopNav } from "./nav-items";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function Sidebar({
  dict,
  handle,
}: {
  dict: Dictionary;
  handle?: string | null;
}) {
  const pathname = usePathname();
  const appName = process.env.NEXT_PUBLIC_APP_NAME ?? dict.appName;

  return (
    <aside className="hidden lg:flex lg:w-[260px] xl:w-[275px] shrink-0 flex-col sticky top-0 h-[100dvh] border-e border-separator px-3 py-3">
      <Link
        href="/home"
        className="px-3 py-3 mb-2 text-[22px] font-bold tracking-tight text-fg"
        aria-label={appName}
      >
        {appName}
      </Link>
      <nav className="flex flex-col gap-0.5" aria-label="Main">
        {desktopNav.map((item) => {
          const href =
            item.href === "/profile" && handle
              ? `/u/${handle}`
              : item.href;
          const active =
            pathname === href ||
            pathname.startsWith(item.href + "/") ||
            (item.href === "/profile" && pathname.startsWith("/u/"));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                "flex items-center gap-4 rounded-xl px-3 py-3 text-[17px] touch-target transition-colors",
                active
                  ? "font-bold text-fg bg-bg-hover"
                  : "text-fg hover:bg-bg-hover",
              )}
            >
              <Icon
                className="h-[26px] w-[26px]"
                strokeWidth={active ? 2.4 : 1.8}
                aria-hidden
              />
              <span>{dict.nav[item.labelKey]}</span>
            </Link>
          );
        })}
      </nav>
      <Link
        href="/compose"
        className="mt-4 mx-1 flex items-center justify-center gap-2 rounded-full bg-accent hover:bg-[#0071e3] text-white font-semibold h-12 transition-colors"
      >
        <PenSquare className="h-5 w-5" aria-hidden />
        {dict.nav.compose}
      </Link>
      <p className="mt-auto px-3 pb-4 text-[12px] text-fg-muted leading-relaxed">
        {dict.tagline}
      </p>
    </aside>
  );
}
