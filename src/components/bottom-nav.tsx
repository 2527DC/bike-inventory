"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBottomNav } from "@/lib/use-bottom-nav";
import { moduleIcon } from "@/lib/module-icons";

export function BottomNav() {
  const pathname = usePathname();
  const { tabs: pinned, hasNav } = useBottomNav();

  const tabs = [
    { key: "home", href: "/", label: "Home", icon: LayoutDashboard },
    ...pinned.map((t) => ({
      key: t.key,
      href: t.href,
      label: t.label,
      icon: moduleIcon(t.icon),
    })),
  ];

  if (!hasNav) return null;

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 safe-bottom"
    >
      <div className="flex items-center justify-around h-16 max-w-xl mx-auto px-2">
        {tabs.map((tab) => {
          const active = isActive(tab.href);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center flex-1 h-full min-w-[44px] gap-0.5 transition-colors focus-ring",
                active ? "text-red-700" : "text-slate-500 hover:text-slate-900"
              )}
            >
              {active && (
                <div className="absolute top-0 w-10 h-0.5 bg-red-700 rounded-full" aria-hidden="true" />
              )}
              <Icon className={cn("h-5 w-5", active && "stroke-[2.25px]")} aria-hidden="true" />
              <span
                className={cn("text-[11px] truncate max-w-[72px]", active ? "font-bold" : "font-medium")}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
