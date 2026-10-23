"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, PenSquare } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { primaryNav } from "./nav-items";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function BottomNav({
  dict,
  onOpenDrawer,
}: {
  dict: Dictionary;
  onOpenDrawer: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-separator bg-black/95 backdrop-blur bottom-nav"
      aria-label="Mobile"
    >
      <div className="grid grid-cols-5 h-14 max-w-lg mx-auto">
        {primaryNav.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 touch-target",
                active ? "text-fg" : "text-fg-muted",
              )}
              aria-current={active ? "page" : undefined}
              aria-label={dict.nav[item.labelKey]}
            >
              <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 1.8} />
            </Link>
          );
        })}
        <Link
          href="/compose"
          className="flex items-center justify-center -mt-3"
          aria-label={dict.nav.compose}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/20">
            <PenSquare className="h-5 w-5" />
          </span>
        </Link>
        {primaryNav.slice(2).map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 touch-target",
                active ? "text-fg" : "text-fg-muted",
              )}
              aria-label={dict.nav[item.labelKey]}
            >
              <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 1.8} />
            </Link>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onOpenDrawer}
        className="sr-only"
        aria-label={dict.nav.more}
      >
        <Menu />
      </button>
    </nav>
  );
}
