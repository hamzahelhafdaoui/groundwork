"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { drawerNav } from "./nav-items";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function MobileDrawer({
  open,
  onClose,
  dict,
  handle,
}: {
  open: boolean;
  onClose: () => void;
  dict: Dictionary;
  handle?: string | null;
}) {
  if (!open) return null;
  const appName = process.env.NEXT_PUBLIC_APP_NAME ?? dict.appName;

  return (
    <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal>
      <button
        type="button"
        className="absolute inset-0 bg-black/70"
        aria-label="Close menu"
        onClick={onClose}
      />
      <div className="absolute inset-y-0 start-0 w-[82%] max-w-xs bg-[#0a0a0a] border-e border-separator p-4 animate-fade-up overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <span className="text-[20px] font-bold">{appName}</span>
          <button
            type="button"
            onClick={onClose}
            className="touch-target flex items-center justify-center rounded-full hover:bg-bg-hover"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex flex-col gap-1" aria-label="More destinations">
          {drawerNav.map((item) => {
            const href =
              item.href === "/profile" && handle
                ? `/u/${handle}`
                : item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={href}
                onClick={onClose}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-[16px] hover:bg-bg-hover touch-target"
              >
                <Icon className="h-5 w-5" aria-hidden />
                {dict.nav[item.labelKey]}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
