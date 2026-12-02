"use client";

import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { BinsManager } from "@/components/bins/bins-manager";

// /bins stays reachable by URL (bookmarks, links from inbound put-away). The screen itself lives
// in src/components/bins/bins-manager.tsx so the Bins tab of /stores renders the same thing
// (plan 1709-priority-build-and-stock-flow, R32).
export default function BinsPage() {
  return (
    <div className="space-y-3">
      <nav
        aria-label="Bins navigation"
        className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-200/80"
      >
        <Link
          href="/stock"
          className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors focus-ring rounded"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Stock &amp; inventory</span>
        </Link>
        <Link
          href="/stores?tab=bins"
          className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors focus-ring"
        >
          <Building2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>Store management</span>
        </Link>
      </nav>
      <BinsManager />
    </div>
  );
}
