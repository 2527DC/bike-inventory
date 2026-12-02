"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowRightLeft,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Eye,
  ExternalLink,
  Loader2,
  MapPin,
  MoreHorizontal,
  Play,
  Truck,
} from "lucide-react";
import { apiTry } from "@/lib/api-client";
import { usePermissions } from "@/lib/use-permissions";
import { useStockLocations } from "../stock/_components/use-stock-locations";
import { ErrorBanner } from "@/components/ui/error-banner";
import type { WorkQueueItem } from "@/app/api/work/queue/route";

function SwipeTaskCard({ item }: { item: WorkQueueItem }) {
  const [revealed, setRevealed] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const startXRef = useRef<number | null>(null);

  const offset = dragOffset !== 0 ? dragOffset : revealed ? -136 : 0;

  const borderAccentClass =
    item.statusTone === "red" || item.statusTone === "amber"
      ? "border-l-4 border-l-amber-500"
      : item.statusTone === "blue"
        ? "border-l-4 border-l-[#185ad8]"
        : "border-l-4 border-l-[#11633e]";
  const dotClass =
    item.statusTone === "red"
      ? "bg-red-600"
      : item.statusTone === "blue"
        ? "bg-[#185ad8]"
        : item.statusTone === "amber"
          ? "bg-amber-500"
          : "bg-[#11633e]";

  const KindIcon =
    item.kind === "inbound"
      ? ArrowDownToLine
      : item.kind === "transfer"
        ? ArrowRightLeft
        : item.kind === "outbound"
          ? Truck
          : ClipboardCheck;

  return (
    <div className={`relative overflow-hidden rounded-[10px] border border-[#dce3ed] ${borderAccentClass} bg-white shadow-[0_3px_12px_rgba(20,36,59,0.03)] select-none`}>
      {/* Revealed Swipe-Left Options (also reachable via the visible ⋯ button) */}
      <div
        aria-hidden={!revealed}
        className="absolute inset-y-0 right-0 w-[136px] flex items-center justify-center gap-1.5 bg-slate-100 border-l border-slate-200 px-2 z-0"
      >
        <Link
          href={item.href}
          tabIndex={revealed ? 0 : -1}
          className="min-w-[56px] min-h-[48px] px-1.5 flex flex-col items-center justify-center rounded-lg text-slate-800 hover:bg-white transition-colors"
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
          <span className="text-[11px] font-semibold mt-0.5 whitespace-nowrap">Open</span>
        </Link>
        <Link
          href={item.secondaryHref}
          tabIndex={revealed ? 0 : -1}
          className="min-w-[62px] min-h-[48px] px-1.5 flex flex-col items-center justify-center rounded-lg text-blue-700 hover:bg-white transition-colors"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <span className="text-[11px] font-semibold mt-0.5 whitespace-nowrap">{item.secondaryLabel}</span>
        </Link>
      </div>

      {/* Foreground Card */}
      <div
        style={{ transform: `translateX(${offset}px)` }}
        onTouchStart={(e) => {
          startXRef.current = e.touches[0].clientX;
        }}
        onTouchMove={(e) => {
          if (startXRef.current === null) return;
          const diff = e.touches[0].clientX - startXRef.current;
          const base = revealed ? -136 : 0;
          const next = Math.max(-148, Math.min(0, base + diff));
          setDragOffset(next);
        }}
        onTouchEnd={() => {
          if (startXRef.current === null) return;
          startXRef.current = null;
          if (dragOffset < -52) setRevealed(true);
          else if (dragOffset > -68) setRevealed(false);
          setDragOffset(0);
        }}
        onTouchCancel={() => {
          startXRef.current = null;
          setDragOffset(0);
        }}
        className="relative z-10 bg-white border-r border-slate-200/80 p-4 flex flex-col gap-3 transition-transform duration-150 ease-out"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-900 tabular-nums">
            {item.refNo}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-800">
              <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
              <span>{item.statusLabel}</span>
            </span>
            <button
              type="button"
              aria-label={revealed ? "Hide card options" : "Show card options"}
              aria-expanded={revealed}
              onClick={() => setRevealed((v) => !v)}
              className="min-h-[44px] min-w-[44px] -my-1.5 -mr-1.5 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 truncate">{item.title}</h3>
            <p className="text-sm text-slate-600 mt-0.5">{item.subtitle}</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
            <KindIcon className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>

        <Link
          href={item.href}
          className="w-full min-h-[48px] px-4 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 shadow-2xs transition-colors focus-visible:outline-2 focus-visible:outline-[#185ad8] bg-[#185ad8] hover:bg-[#1047b3] text-white"
        >
          {item.statusTone === "red" ? (
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{item.ctaLabel}</span>
        </Link>
      </div>
    </div>
  );
}

/**
 * Rider-style Guided Shift Hub (`simple_my_work_2` Stitch design).
 * Simple-English task choices + live swipeable "Needs action" stack, keeping `/` KPI Dashboard intact.
 */
export default function MyWorkPage() {
  const { canView } = usePermissions();
  const { stores, loading: storesLoading } = useStockLocations();
  const [selectedStoreId, setSelectedStoreId] = useState("");
  const [queue, setQueue] = useState<WorkQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const qs = selectedStoreId ? `?storeId=${encodeURIComponent(selectedStoreId)}` : "";
    apiTry<{ items: WorkQueueItem[] }>(`/api/work/queue${qs}`).then(({ data, error: err }) => {
      if (cancelled) return;
      if (err) {
        setError(err);
        setQueue([]);
      } else {
        setQueue(data?.items ?? []);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedStoreId, reloadTick]);

  const tasks = [
    {
      key: "inbound",
      show: canView("inbound"),
      title: "Receive goods",
      subtitle: "Inbound",
      href: "/inbound",
      Icon: ArrowDownToLine,
    },
    {
      key: "deliveries",
      show: canView("deliveries"),
      title: "Send to customer",
      subtitle: "Outbound",
      href: "/deliveries",
      Icon: Truck,
    },
    {
      key: "transfers",
      show: canView("transfers"),
      title: "Move stock",
      subtitle: "Stock transfer",
      href: "/transfers",
      Icon: ArrowRightLeft,
    },
    {
      key: "stock_audit",
      show: canView("stock_audit"),
      title: "Count a bin",
      subtitle: "Stock audit",
      href: "/stock-audit",
      Icon: ClipboardCheck,
    },
  ].filter((t) => t.show);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      {/* Facility Store Pill */}
      <div className="flex items-center justify-between">
        <div className="relative inline-flex items-center">
          <MapPin className="h-4 w-4 text-[#185ad8] absolute left-3 pointer-events-none" aria-hidden="true" />
          <select
            aria-label="Filter work tasks by store"
            value={selectedStoreId}
            disabled={storesLoading}
            onChange={(e) => setSelectedStoreId(e.target.value)}
            className="min-h-[40px] pl-9 pr-8 py-1.5 rounded-full border border-[#d5e4ff] bg-white text-sm font-semibold text-[#18283e] shadow-2xs cursor-pointer focus-visible:outline-2 focus-visible:outline-[#185ad8]"
          >
            <option value="">{storesLoading ? "Loading stores…" : "All stores"}</option>
            {stores.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <Link
          href="/stock"
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Open Stock &amp; inventory
        </Link>
      </div>

      {/* Conversational Task Launcher */}
      <section aria-labelledby="work-heading" className="space-y-3">
        <div>
          <h1 id="work-heading" className="text-xl font-bold tracking-tight text-slate-900 text-balance">
            What do you need to do?
          </h1>
          <p className="text-sm text-slate-500">Choose a task to start</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {tasks.map(({ key, title, subtitle, href, Icon }) => (
            <Link
              key={key}
              href={href}
              className="group min-h-[64px] px-4 py-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 shadow-2xs flex items-center justify-between gap-3 transition-all focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-900 shrink-0">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span className="block text-base font-semibold text-slate-900 truncate leading-tight">
                    {title}
                  </span>
                  <span className="block text-xs font-medium text-slate-500 mt-0.5">{subtitle}</span>
                </div>
              </div>
              <ChevronRight
                className="h-5 w-5 text-slate-400 shrink-0 group-hover:translate-x-0.5 transition-transform"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* Needs Action Queue */}
      <section aria-labelledby="needs-action-heading" className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 id="needs-action-heading" className="text-base font-bold text-slate-900">
              Needs action
            </h2>
            <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-amber-500 text-slate-950 text-xs font-bold tabular-nums">
              {queue.length}
            </span>
          </div>
          <span className="text-xs text-slate-500">Swipe card left or tap ⋯ for options</span>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500 rounded-xl border border-slate-200 bg-white">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Checking pending tasks…</span>
          </div>
        ) : error ? (
          <ErrorBanner
            message={error}
            onRetry={() => setReloadTick((n) => n + 1)}
          />
        ) : queue.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-xl border border-slate-200 bg-white space-y-1">
            <p className="text-sm font-semibold text-slate-800">All caught up</p>
            <p className="text-xs text-slate-500">
              No pending inbound lines, arrivals, unreserved orders, or assigned bin counts right now.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {queue.map((item) => (
              <SwipeTaskCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
