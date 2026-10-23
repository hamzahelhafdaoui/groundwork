"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Sidebar } from "./sidebar";
import { BottomNav } from "./bottom-nav";
import { MobileDrawer } from "./mobile-drawer";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function AppShell({
  dict,
  handle,
  children,
  rightRail,
}: {
  dict: Dictionary;
  handle?: string | null;
  children: React.ReactNode;
  rightRail?: React.ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="app-shell mx-auto max-w-[1280px] flex">
      <Sidebar dict={dict} handle={handle} />
      <div className="flex-1 min-w-0 flex flex-col border-x border-separator max-w-[600px] mx-auto lg:mx-0 w-full">
        <header className="lg:hidden sticky top-0 z-30 flex items-center gap-2 border-b border-separator bg-black/90 backdrop-blur px-3 h-12">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="touch-target flex items-center justify-center rounded-full hover:bg-bg-hover"
            aria-label={dict.nav.more}
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-bold text-[17px]">
            {process.env.NEXT_PUBLIC_APP_NAME ?? dict.appName}
          </span>
        </header>
        <main className="flex-1 pb-[calc(56px+env(safe-area-inset-bottom,0px))] lg:pb-0">
          {children}
        </main>
      </div>
      {rightRail}
      <BottomNav dict={dict} onOpenDrawer={() => setDrawerOpen(true)} />
      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        dict={dict}
        handle={handle}
      />
    </div>
  );
}
