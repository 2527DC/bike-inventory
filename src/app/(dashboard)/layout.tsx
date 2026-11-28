"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { Header } from "@/components/header";
import { BottomNav } from "@/components/bottom-nav";
import { AppSidebar } from "@/components/app-sidebar";
import { PwaInstallBanner } from "@/components/pwa-install-banner";
import { useBottomNav } from "@/lib/use-bottom-nav";
import { ApprovalsBadge } from "@/components/approvals-badge";
import { NotificationsBell } from "@/components/notifications-bell";
import { PushPromptCard } from "@/components/push-prompt-card";
import { usePermissions } from "@/lib/use-permissions";
import { useInboxSync } from "@/stores/inbox";
import { cn } from "@/lib/utils";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const { hasNav } = useBottomNav();
  const { role } = usePermissions();
  useInboxSync();

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    redirect("/login");
  }

  const sessionUser = session?.user as { userId?: string; name?: string } | undefined;
  if (!sessionUser?.userId) {
    redirect("/login");
  }

  const userName = sessionUser.name || "Operator";
  const initials = userName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className={cn("flex min-h-screen bg-[#F8FAFC]", !hasNav && "nav-hidden")}>
      {/* Desktop sidebar (lg+) */}
      <AppSidebar className="hidden lg:flex" />

      <div className="flex flex-col flex-1 min-w-0 min-h-screen">
        {/* Mobile top header (< lg) */}
        <div className="lg:hidden">
          <Header />
        </div>

        {/* Desktop Stitch Top Context Bar (`lg+`, deliberately non-sticky so sticky table headers work cleanly) */}
        <div className="hidden lg:flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 xl:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200/80 text-xs font-semibold text-slate-800">
              <Store className="h-3.5 w-3.5 text-red-700 shrink-0" aria-hidden="true" />
              <span>BCH Network</span>
            </span>
            <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              <span>Live Operations</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <ApprovalsBadge />
            <NotificationsBell />
            <span className="h-5 w-px bg-slate-200 mx-0.5" aria-hidden="true" />
            <Link
              href="/profile"
              className="flex items-center gap-2.5 rounded-lg px-2 py-1 hover:bg-slate-50 transition-colors focus-ring"
            >
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-slate-900">{userName}</p>
                <p className="text-[10px] font-medium text-slate-500">{role?.name || "Staff"}</p>
              </div>
              <span className="h-8 w-8 rounded-full bg-red-700 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                {initials}
              </span>
            </Link>
          </div>
        </div>

        <main className="flex-1 pb-nav lg:pb-10">
          <div className="w-full max-w-[1440px] mx-auto px-4 py-4 lg:px-6 xl:px-8 lg:py-6">
            <PushPromptCard />
            {children}
          </div>
        </main>

        {/* PWA Install Banner */}
        <PwaInstallBanner />

        {/* Mobile bottom nav (hidden on desktop) */}
        <div className="lg:hidden">
          <BottomNav />
        </div>
      </div>
    </div>
  );
}
