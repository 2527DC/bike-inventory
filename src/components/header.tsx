"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { HeaderMenu } from "@/components/header-menu";
import { ApprovalsBadge } from "@/components/approvals-badge";
import { NotificationsBell } from "@/components/notifications-bell";

export function Header() {
  const { data: session } = useSession();
  const userName = session?.user?.name || "User";
  const initials = userName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-[#dce3ed] safe-top">
      <div className="flex items-center justify-between h-14 px-4 w-full">
        <Link href="/" className="flex items-center gap-2 focus-ring rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="BCH OPS" className="h-8 w-8 rounded-md object-cover border border-[#dce3ed]" />
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-[#18283e]">
              BCH Ops
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#526178]">
              Live Hub
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-1.5">
          <ApprovalsBadge />
          <NotificationsBell />
          <Link
            href="/profile"
            aria-label="Profile and sign out"
            className="flex items-center gap-2 rounded-lg p-1 hover:bg-[#edf2fa] transition-colors focus-ring min-h-[36px]"
          >
            <span className="text-xs font-medium text-[#526178] hidden sm:block max-w-[120px] truncate">
              {userName}
            </span>
            <span className="h-8 w-8 rounded-full bg-[#dbe7ff] text-[#184fb5] flex items-center justify-center shrink-0">
              <span className="text-[11px] font-bold">
                {initials}
              </span>
            </span>
          </Link>
          <HeaderMenu />
        </div>
      </div>
    </header>
  );
}
