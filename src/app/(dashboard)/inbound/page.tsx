"use client";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Truck, Loader2, Calendar, Cloud, Download, X, Clock, CheckCircle2, BookmarkCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
import { useDebounce } from "@/hooks/use-debounce";
import { type DateRangeKey } from "@/components/date-filter";
import { FilterSheet } from "@/components/filter-sheet";
import { usePermissions } from "@/lib/use-permissions";
import { ErrorBanner } from "@/components/ui/error-banner";
import { SkeletonList } from "@/components/ui/skeleton";
import { apiFetch, apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { isInboundQuickFilter, type InboundQuickFilter } from "@/lib/inbound/filters";
import { InvoiceReviewModal } from "../purchase-orders/new/_components/invoice-review-modal";
import type { VendorOption } from "../purchase-orders/new/_components/vendor-section";

const log = createLogger("inbound");

interface InboundShipment {
  id: string;
  shipmentNo: string;
  billNo: string;
  billDate: string;
  expectedDeliveryDate: string;
  status: string;
  totalAmount: number;
  totalItems: number;
  deliveredAt: string | null;
  createdAt: string;

  createdBy: { name: string };
  lineItems: { productName: string; quantity: number; isDelivered: boolean }[];
  _count: { lineItems: number; preBookings: number };
}

interface Stats {
  inTransit: { shipments: number; items: number };
  arrivingThisWeek: { shipments: number; items: number };
  preBookingsWaiting: number;
  deliveredThisMonth: number;
}

interface ZohoBillPreview {
  id: string;
  zohoId: string;
  data: {
    billNumber: string;
    vendorName: string;
    date: string;
    total: number;
    balance: number;
    lineItems: Array<{ name: string; sku: string; quantity: number; rate: number; itemTotal: number }>;
  };
}

type StatusFilter = "ALL" | "IN_TRANSIT" | "LEGACY";

interface LegacyInward {
  id: string;
  referenceNo: string;
  brandName: string;
  createdAt: string;
  createdBy: string;
  items: { productName: string; sku: string; quantity: number }[];
  totalQuantity: number;
}

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function daysUntil(d: string) {
  const diff = Math.ceil((new Date(d).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return `${Math.abs(diff)}d overdue`;
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `${diff} days`;
}

const STATUS_BADGE: Record<string, { variant: "success" | "warning" | "info" | "default"; label: string }> = {
  IN_TRANSIT: { variant: "warning", label: "In Transit" },
  // "Completed", not "Delivered" (plan 2109-inbound-bins-navigation-fixes, R30): a shipment
  // whose every line is received. "Delivered" read like an outward to a customer.
  DELIVERED: { variant: "success", label: "Completed" },
  PARTIALLY_DELIVERED: { variant: "info", label: "Partial" },
};

// The filter SHEET keeps what the chips do not cover: In Transit and the Pre-Merge history,
// beside the date range. Partial / This week / Completed moved to the chip row (R30).
const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "IN_TRANSIT", label: "In Transit" },
  { key: "LEGACY", label: "Pre-Merge" },
];

// ── Quick filter chips (plan 2109-inbound-bins-navigation-fixes, R30, Q22a / Q23a) ──
//
// One tap each, kept in the URL as `?filter=` so a link can open a chip — the dashboard's
// inbound-approvals card opens `/inbound?filter=not_approved`. The server owns what each chip
// means (`src/lib/inbound/filters.ts`) and returns every chip's count in the list response.
type QuickChip = "all" | InboundQuickFilter;

const QUICK_CHIPS: { key: QuickChip; label: string }[] = [
  { key: "all", label: "All" },
  { key: "not_approved", label: "Not approved" },
  { key: "returned", label: "Returned" },
  { key: "approved_not_received", label: "Approved, not received" },
  { key: "partial", label: "Partial" },
  { key: "completed", label: "Completed" },
  { key: "this_week", label: "This week" },
];

export default function InboundPage() {
  return (
    <Suspense fallback={<SkeletonList count={6} type="card" />}>
      <InboundScreen />
    </Suspense>
  );
}

// `useSearchParams` in a Client Component must sit under a Suspense boundary, or the production
// build fails prerendering this page (node_modules/next/dist/docs … use-search-params.md,
// "Prerendering") — the same shape as `purchase-orders/page.tsx`.
function InboundScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawChip = searchParams.get("filter");
  const chip: QuickChip = isInboundQuickFilter(rawChip) ? rawChip : "all";

  const { canFetch, canCreate } = usePermissions();
  // 1 Inbound › Fetch — the tick the pull routes check for `module: "inbound"` (plan
  // 1410-per-module-fetch-permissions). One tick fetches and imports.
  const canFetchBills = canFetch("inbound");
  const canUploadVendorInvoice = canCreate("purchase_orders") || canCreate("inbound");
  const [vendors, setVendors] = useState<VendorOption[]>([]);

  useEffect(() => {
    if (!canUploadVendorInvoice) return;
    let cancelled = false;
    apiTry<VendorOption[]>("/api/vendors?limit=500").then(({ data }) => {
      if (!cancelled && data) setVendors(data);
    });
    return () => {
      cancelled = true;
    };
  }, [canUploadVendorInvoice]);

  const [shipments, setShipments] = useState<InboundShipment[]>([]);
  const [counts, setCounts] = useState<Partial<Record<QuickChip, number>>>({});
  const [legacyInwards, setLegacyInwards] = useState<LegacyInward[]>([]);
  const [isLegacy, setIsLegacy] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  // A chip and a sheet status are one choice, never both: the server lets `filter` win, so a
  // leftover sheet status would silently do nothing. Choosing one clears the other.
  // `replace`, not `push`: flicking between chips should not fill the back button.
  const selectChip = (next: QuickChip) => {
    setFilter("ALL");
    router.replace(next === "all" ? "/inbound" : `/inbound?filter=${next}`, { scroll: false });
  };
  const selectStatus = (next: StatusFilter) => {
    setFilter(next);
    if (chip !== "all") router.replace("/inbound", { scroll: false });
  };
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [dateFilter, setDateFilter] = useState<DateRangeKey>("all");
  const [dateFrom, setDateFrom] = useState<string | undefined>();
  const [dateTo, setDateTo] = useState<string | undefined>();

  // Zoho fetch flow
  const [fetchStep, setFetchStep] = useState<"idle" | "pickDate" | "fetching" | "selecting" | "importing">("idle");
  const [fetchProgress, setFetchProgress] = useState("");
  const [fetchError, setFetchError] = useState("");
  const [fetchPullId, setFetchPullId] = useState("");
  const [fetchDays, setFetchDays] = useState<number>(7);
  const [fetchCustomFrom, setFetchCustomFrom] = useState("");
  const [fetchCustomTo, setFetchCustomTo] = useState("");
  const [fetchSummary, setFetchSummary] = useState("");
  // The bills this window found that are ALREADY in — rendered as a neutral card with a link
  // to each shipment, not as errors. They used to be pushed into errors[] by the server and
  // shown in a red banner, which made a normal re-fetch look like a failure.
  const [alreadyImported, setAlreadyImported] = useState<Array<{ ref: string; where?: string; id?: string; no?: string; status?: string }>>([]);
  // The fetch that produced the current error, so Retry re-runs THAT fetch. It used to call
  // fetchData(), which reloads the local shipment list and does not retry anything.
  const lastFetchRef = useRef<"search" | "range">("range");
  const [listError, setListError] = useState("");
  const [billSearchNo, setBillSearchNo] = useState("");
  const [billPreviews, setBillPreviews] = useState<ZohoBillPreview[]>([]);
  const [selectedBills, setSelectedBills] = useState<Set<string>>(new Set());

  const fetchData = useCallback(() => {
    setLoading(true);
    setListError("");
    const params = new URLSearchParams({ limit: "50" });
    if (chip !== "all") params.set("filter", chip);
    else if (filter !== "ALL") params.set("status", filter);
    if (debouncedSearch.length >= 2) params.set("search", debouncedSearch);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);

    // `apiFetch`, not `fetch().then(r => r.json())` (CLAUDE.md): an expired session answers
    // with the login page's HTML and the raw `.json()` threw "Unexpected token <".
    Promise.all([
      apiFetch<{
        shipments: InboundShipment[] | LegacyInward[];
        isLegacy?: boolean;
        counts?: Partial<Record<QuickChip, number>>;
      }>(`/api/inbound?${params}`),
      apiFetch<Stats>("/api/inbound/stats"),
    ])
      .then(([list, statsData]) => {
        if (list.isLegacy) {
          setLegacyInwards((list.shipments as LegacyInward[]) || []);
          setShipments([]);
          setIsLegacy(true);
        } else {
          setShipments((list.shipments as InboundShipment[]) || []);
          setLegacyInwards([]);
          setIsLegacy(false);
          // The Pre-Merge list has no chips of its own, so it leaves the last counts in place.
          if (list.counts) setCounts(list.counts);
        }
        setStats(statsData);
      })
      .catch((e) => {
        // listError, NOT fetchError. Failing to LOAD the shipment list is a different
        // failure from a Zoho fetch going wrong, and sharing one banner meant a load error
        // offered a Retry that re-ran a Zoho pull, and vice versa.
        log.error("inbound list load failed", { message: e instanceof Error ? e.message : String(e) });
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          setListError("You are offline. Check your connection and retry.");
        } else {
          setListError(e instanceof Error ? e.message : "Failed to load data. Tap retry.");
        }
      })
      .finally(() => setLoading(false));
  }, [chip, filter, debouncedSearch, dateFrom, dateTo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ─── Zoho Bill Fetch ───
  //
  // `fetchWithTimeout` is GONE. It was a hand-rolled AbortController wrapper that returned a
  // raw Response, so every call site still did `.then(r => r.json())` — the exact pattern
  // CLAUDE.md bans, and the reason an expired session showed up as
  // "Unexpected token '<'" instead of "your session has expired". `apiFetch`'s `timeoutMs`
  // does the same job and keeps the HTML guard.

  /**
   * MODE IS AN ARGUMENT, not read from state.
   *
   * The old version decided search-vs-range by reading `billSearchNo` at call time, so the
   * Fetch button used the search text whenever the box happened to be non-empty — the range
   * chips were silently ignored (D7, defect 1). Passing the mode explicitly makes the two
   * buttons mean what they say and removes the stale-closure hazard entirely.
   */
  const handleFetchBills = useCallback(async (mode: "search" | "range") => {
    lastFetchRef.current = mode;
    setFetchStep("fetching");
    setFetchError("");
    setFetchSummary("");
    setFetchProgress("Connecting to Zoho…");
    try {
      const init = await apiFetch<{ pullId: string }>("/api/zoho/trigger-pull", {
        method: "POST", json: { module: "inbound", step: "init" }, timeoutMs: 20_000,
      });
      const pullId = init.pullId;
      setFetchPullId(pullId);

      // No local date arithmetic. `new Date()` + `toISOString().slice(0,10)` on an IST
      // browser rolls back a day before 05:30, so "3 days" fetched the wrong three days.
      // The server resolves the window in IST and reports what it used.
      const body: Record<string, unknown> =
        mode === "search"
          ? { searchText: billSearchNo.trim() }
          : fetchDays === -1
            ? { fromDate: fetchCustomFrom || undefined, toDate: fetchCustomTo || undefined }
            : { days: fetchDays };

      setFetchProgress(
        mode === "search" ? `Searching for bill "${billSearchNo.trim()}"…` : "Pulling bills…"
      );

      const billRes = await apiFetch<{
        billsNew: number; apiCalls: number; errors: string[]; fetched: number;
        window: { from: string; to: string; clampedToFy: boolean } | null;
        skipped: { counts: { alreadyImported: number }; items: Array<{ ref: string; where?: string; id?: string; no?: string; status?: string }> };
      }>("/api/zoho/trigger-pull", {
        method: "POST", json: { module: "inbound", step: "bills", pullId, ...body }, timeoutMs: 60_000,
      });

      const billsFound = billRes.billsNew || 0;
      const w = billRes.window;
      const rangeLabel = w ? `${w.from} – ${w.to}` : `"${billSearchNo.trim()}"`;
      setAlreadyImported(billRes.skipped?.items ?? []);
      setFetchSummary(
        `${billRes.fetched ?? 0} found in Zoho (${rangeLabel})` +
        (billRes.skipped?.counts.alreadyImported ? ` · ${billRes.skipped.counts.alreadyImported} already imported` : "")
      );

      setFetchProgress(`Found ${billsFound} new bill${billsFound !== 1 ? "s" : ""}. Finalizing…`);
      await apiTry("/api/zoho/trigger-pull", {
        method: "POST",
        json: {
          module: "inbound", step: "finalize", pullId,
          billsNew: billRes.billsNew, apiCalls: billRes.apiCalls, allErrors: billRes.errors || [],
        },
        timeoutMs: 20_000,
      }).then((r) => { if (r.error) log.warn("finalize failed", { pullId, error: r.error }); });

      setFetchProgress("Loading preview…");
      const previewData = await apiFetch<{ previews: Array<ZohoBillPreview & { entityType: string; status: string }> }>(
        `/api/zoho/pull-review?module=inbound&pullId=${encodeURIComponent(pullId)}`, { timeoutMs: 20_000 }
      );
      const billItems = (previewData.previews || []).filter(
        (p) => p.entityType === "bill" && p.status === "PENDING"
      );
      setBillPreviews(billItems);
      setSelectedBills(new Set(billItems.map((b) => b.id)));
      setFetchStep(billItems.length > 0 ? "selecting" : "idle");

      if (billItems.length === 0) {
        // The already-imported list is NOT an error any more — it renders as its own neutral
        // card. This message is only about the genuinely empty outcomes.
        setFetchError(
          billRes.skipped?.counts.alreadyImported
            ? `${billRes.fetched} bill${billRes.fetched === 1 ? "" : "s"} dated ${rangeLabel}, all already imported.`
            : `Zoho has no bills dated ${rangeLabel}.`
        );
        if (mode === "search") setBillSearchNo("");
      }
    } catch (e) {
      log.error("bill fetch failed", { mode, message: e instanceof Error ? e.message : String(e) });
      setFetchError(e instanceof Error ? e.message : "Fetch failed");
      setFetchStep("idle");
    } finally {
      setFetchProgress("");
    }
  }, [billSearchNo, fetchDays, fetchCustomFrom, fetchCustomTo]);

  const toggleBill = (id: string) => {
    setSelectedBills(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImportSelected = async () => {
    if (selectedBills.size === 0) return;
    setFetchStep("importing");
    try {
      // `apiFetch` throws with the server's message on failure, and never parses HTML as JSON.
      // `module: "inbound"` makes the server build shipments; it no longer reads `source` or
      // `entityType` from the body.
      const res = await apiFetch<{ bills?: number; errors?: string[] }>("/api/zoho/pull-review/approve", {
        method: "POST",
        json: { module: "inbound", pullId: fetchPullId, action: "approve", previewIds: Array.from(selectedBills) },
      });
      const imported = res?.bills || 0;
      const errors = res?.errors || [];
      setFetchStep("idle");
      setBillPreviews([]);
      setSelectedBills(new Set());
      setBillSearchNo("");
      fetchData();
      if (errors.length > 0 || imported === 0) {
        const msgs = [...errors];
        if (imported === 0 && errors.length === 0) msgs.push("No bills were imported — they may already exist");
        setFetchError(msgs.join("\n"));
      }
    } catch (e) {
      log.error("bill import failed", {
        pullId: fetchPullId,
        bills: selectedBills.size,
        message: e instanceof Error ? e.message : String(e),
      });
      setFetchError(e instanceof Error ? e.message : "Import failed");
      setFetchStep("selecting");
    }
  };

  return (
    <div className="space-y-3.5 pb-8">
      <WorkbenchHeader
        eyebrow="Inbound Operations"
        title="Inwards & Shipments"
        subtitle="Vendor invoice intake, Zoho bills, transit tracking, and bin putaway"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canUploadVendorInvoice && (
              <InvoiceReviewModal
                vendors={vendors}
                onSuccess={(result) => {
                  fetchData();
                  router.push(`/inbound/${result.inboundShipmentId}`);
                }}
              />
            )}
            {canFetchBills && fetchStep !== "pickDate" && (
              <button
                type="button"
                onClick={() => setFetchStep("pickDate")}
                disabled={fetchStep === "fetching" || fetchStep === "importing"}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-semibold bg-[#185ad8] hover:bg-[#1047b3] text-white disabled:opacity-50 transition-colors focus-ring cursor-pointer"
              >
                {fetchStep === "fetching" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{fetchStep === "fetching" ? "Fetching…" : "Fetch Inbound"}</span>
              </button>
            )}
          </div>
        }
      />

      {/* Fetch Date Picker */}
      {fetchStep === "pickDate" && (
        <div className="bg-white border border-slate-300 rounded-lg p-3.5 space-y-3">
          {/* Bill Number Search */}
          <div>
            <label htmlFor="inbound-bill-search" className="text-xs font-semibold text-slate-700 block mb-1.5">
              Search specific Zoho bill:
            </label>
            <div className="flex gap-2">
              <Input
                id="inbound-bill-search"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="e.g. EB/10311/FY27"
                value={billSearchNo}
                onChange={(e) => setBillSearchNo(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && billSearchNo.trim()) void handleFetchBills("search"); }}
                className="flex-1 text-xs min-h-[40px] font-mono"
              />
              <button
                type="button"
                onClick={() => void handleFetchBills("search")}
                disabled={!billSearchNo.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg text-xs font-semibold bg-[#185ad8] hover:bg-[#1047b3] text-white disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" /> Find
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3">
            <p className="text-xs font-semibold text-slate-700 mb-2">Or fetch by date range:</p>
            <div className="flex flex-wrap gap-2 mb-3">
              {[
                { label: "3 days", value: 3 },
                { label: "7 days", value: 7 },
                { label: "14 days", value: 14 },
                { label: "30 days", value: 30 },
                { label: "Custom", value: -1 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFetchDays(opt.value)}
                  className={`px-3 min-h-[38px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    fetchDays === opt.value
                      ? "bg-[#185ad8] text-white border-[#185ad8]"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {fetchDays === -1 && (
              <div className="flex flex-wrap gap-2 mb-3">
                <div>
                  <label htmlFor="inbound-fetch-from" className="text-[11px] font-semibold text-slate-500 block mb-0.5">From</label>
                  <input
                    id="inbound-fetch-from"
                    type="date"
                    value={fetchCustomFrom}
                    onChange={(e) => setFetchCustomFrom(e.target.value)}
                    className="px-2.5 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="inbound-fetch-to" className="text-[11px] font-semibold text-slate-500 block mb-0.5">To (default today)</label>
                  <input
                    id="inbound-fetch-to"
                    type="date"
                    value={fetchCustomTo}
                    onChange={(e) => setFetchCustomTo(e.target.value)}
                    className="px-2.5 min-h-[40px] text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void handleFetchBills("range")}
              disabled={fetchDays === -1 && !fetchCustomFrom}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg text-xs font-semibold bg-[#185ad8] hover:bg-[#1047b3] text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" /> Fetch
            </button>
            <button
              type="button"
              onClick={() => { setFetchStep("idle"); setBillSearchNo(""); }}
              className="px-3.5 min-h-[40px] rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Fetch Progress */}
      {fetchStep === "fetching" && fetchProgress && (
        <div role="status" className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg p-2.5">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600 shrink-0" aria-hidden="true" />
          <span className="text-xs text-blue-800 font-medium">{fetchProgress}</span>
        </div>
      )}

      {/* Loading the shipment LIST failed */}
      {listError && (
        <ErrorBanner
          message={listError}
          type={typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error"}
          onRetry={() => { setListError(""); fetchData(); }}
          onDismiss={() => setListError("")}
        />
      )}

      {/* Fetch Error */}
      {fetchError && (
        <ErrorBanner
          message={fetchError}
          type={typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error"}
          onRetry={() => { setFetchError(""); void handleFetchBills(lastFetchRef.current); }}
          onDismiss={() => setFetchError("")}
        />
      )}

      {/* What the window found */}
      {fetchSummary && (
        <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-600 tabular-nums">
          {fetchSummary}
        </div>
      )}

      {/* ALREADY IMPORTED */}
      {alreadyImported.length > 0 && (
        <Card className="border-slate-200 rounded-lg shadow-none bg-white">
          <CardContent className="p-3.5">
            <p className="text-xs font-semibold text-slate-800 mb-1.5 tabular-nums">
              Already imported ({alreadyImported.length})
            </p>
            <ul className="space-y-1">
              {alreadyImported.map((it) => (
                <li key={it.ref} className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono">{it.ref}</span>
                  {it.no && it.id ? (
                    <>
                      <span className="text-slate-400" aria-hidden="true">→</span>
                      <Link href={`/inbound/${it.id}`} className="text-blue-700 underline font-mono font-medium">
                        {it.no}
                      </Link>
                      {it.status && <Badge variant="default" className="text-[10px]">{it.status}</Badge>}
                    </>
                  ) : (
                    <span className="text-slate-400">→ in accounts</span>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Bill Selection Panel */}
      {fetchStep === "selecting" && billPreviews.length > 0 && (
        <Card className="border-slate-300 rounded-lg shadow-none bg-white">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-bold text-slate-900 tabular-nums">
                {billPreviews.length} new bill{billPreviews.length !== 1 ? "s" : ""} from Zoho
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setFetchStep("idle"); setBillPreviews([]); }}
                  className="min-h-[36px] px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleImportSelected()}
                  disabled={selectedBills.size === 0}
                  className="inline-flex items-center gap-1.5 bg-[#185ad8] hover:bg-[#1047b3] text-white px-3.5 min-h-[38px] rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" /> Import {selectedBills.size}
                </button>
              </div>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {billPreviews.map((bill) => (
                <label
                  key={bill.id}
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer transition-colors min-h-[44px] border ${
                    selectedBills.has(bill.id) ? "bg-blue-50/70 border-blue-400" : "bg-white border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedBills.has(bill.id)}
                    onChange={() => toggleBill(bill.id)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-slate-900"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-900">{bill.data.billNumber}</span>
                      <span className="text-xs font-bold text-slate-900 tabular-nums">{formatINR(bill.data.total)}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 truncate">{bill.data.vendorName}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {bill.data.date && new Date(bill.data.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      {bill.data.lineItems.length > 0 && (
                        <span className="ml-1.5">· {bill.data.lineItems.reduce((s, li) => s + li.quantity, 0)} items ({bill.data.lineItems.length} lines)</span>
                      )}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Importing indicator */}
      {fetchStep === "importing" && (
        <div role="status" className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg p-3">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
          <span className="text-xs text-blue-800 font-medium">Importing bills &amp; creating shipments…</span>
        </div>
      )}

      {/* Stats — tap a card to filter the list */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <KpiTile
            label="In Transit"
            value={stats.inTransit.items.toLocaleString("en-IN")}
            hint={`${stats.inTransit.shipments} bills`}
            tone="warning"
            icon={<Truck className="h-4 w-4" />}
            active={filter === "IN_TRANSIT" && chip === "all"}
            onClick={() => selectStatus(filter === "IN_TRANSIT" && chip === "all" ? "ALL" : "IN_TRANSIT")}
          />
          <KpiTile
            label="This Week"
            value={stats.arrivingThisWeek.items.toLocaleString("en-IN")}
            hint={`${stats.arrivingThisWeek.shipments} bills due`}
            tone="info"
            icon={<Clock className="h-4 w-4" />}
            active={chip === "this_week"}
            onClick={() => selectChip(chip === "this_week" ? "all" : "this_week")}
          />
          <KpiTile
            label="Pre-booked"
            value={stats.preBookingsWaiting.toLocaleString("en-IN")}
            hint="Waiting reservations"
            tone="neutral"
            icon={<BookmarkCheck className="h-4 w-4" />}
          />
          <KpiTile
            label="Completed"
            value={stats.deliveredThisMonth.toLocaleString("en-IN")}
            hint="Received this month"
            tone="success"
            icon={<CheckCircle2 className="h-4 w-4" />}
            active={chip === "completed"}
            onClick={() => selectChip(chip === "completed" ? "all" : "completed")}
          />
        </div>
      )}

      {/* Search + Filters */}
      <search aria-label="Search and filter inbound shipments" className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="relative flex-1">
            <label htmlFor="inbound-search" className="sr-only">
              Search bill number or shipment number
            </label>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" aria-hidden="true" />
            <Input
              id="inbound-search"
              name="search"
              type="search"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Search bill number, shipment code, or brand…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-9 min-h-[44px] lg:min-h-[40px] bg-white border-slate-200 rounded-lg"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 focus-ring rounded"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <FilterSheet
            dateValue={dateFilter}
            onDateChange={(key, from, to) => { setDateFilter(key); setDateFrom(from); setDateTo(to); }}
            groups={[{
              label: "Status",
              value: chip === "all" ? filter : "ALL",
              defaultValue: "ALL",
              options: STATUS_OPTIONS,
              onChange: (key) => selectStatus(key as StatusFilter),
            }]}
          />
        </div>

        {/* Quick filters (R30). Horizontal, scrolls sideways on a phone rather than wrapping into
            three rows; the page itself never scrolls horizontally. */}
        <div
          role="group"
          aria-label="Quick filters"
          className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-0.5"
        >
          {QUICK_CHIPS.map((c) => {
            const active = chip === c.key && (c.key !== "all" || filter === "ALL");
            const n = counts[c.key];
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={active}
                onClick={() => selectChip(c.key)}
                className={`shrink-0 min-h-[40px] rounded-full border px-3 text-xs font-semibold whitespace-nowrap tabular-nums transition-colors focus-ring cursor-pointer ${
                  active
                    ? "bg-[#185ad8] text-white border-[#185ad8]"
                    : c.key === "not_approved" && (n ?? 0) > 0
                      ? "bg-[#fff6dd] text-[#865400] border-[#efdca7]"
                      : "bg-white text-[#526178] border-[#dce3ed] hover:bg-[#f0f4fa]"
                }`}
              >
                {c.label}
                {n !== undefined && c.key !== "all" ? ` · ${n}` : ""}
              </button>
            );
          })}
        </div>
      </search>

      {/* List */}
      {loading ? (
        <SkeletonList count={6} type="card" />
      ) : isLegacy ? (
        legacyInwards.length === 0 ? (
          <div className="text-center py-12">
            <Truck className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-400">No pre-merge inward records found</p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-slate-500 mb-1">Showing {legacyInwards.length} inward records from before the merge</p>
            {legacyInwards.map((g) => (
              <Card key={g.id} className="border-slate-200 mb-2">
                <CardContent className="p-3">
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex-1 min-w-0 mr-2">
                      <p className="text-sm font-semibold text-slate-900">{g.brandName}</p>
                      <p className="text-xs text-slate-500">Ref: {g.referenceNo}</p>
                    </div>
                    <Badge variant="success">Received</Badge>
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    {g.items.map((item, idx) => (
                      <p key={idx} className="text-xs text-slate-600">
                        {item.productName} {item.sku ? `(${item.sku})` : ""} <span className="text-slate-400">x {item.quantity}</span>
                      </p>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                    <span>{formatDate(g.createdAt)}</span>
                    <span className="ml-auto">By: {g.createdBy}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : shipments.length === 0 ? (
        <div className="text-center py-12">
          <Truck className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-400">No shipments found</p>
          {canFetchBills && (
            <button
              onClick={() => setFetchStep("pickDate")}
              className="mt-3 px-4 py-2 bg-[#185ad8] hover:bg-[#1047b3] text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
            >
              Fetch Inbound from Zoho
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {shipments.map((s) => {
            const badge = STATUS_BADGE[s.status] || { variant: "default" as const, label: s.status };
            const overdue = s.status === "IN_TRANSIT" && daysUntil(s.expectedDeliveryDate).includes("overdue");
            const accent = overdue
              ? "border-l-red-500"
              : s.status === "IN_TRANSIT"
              ? "border-l-amber-400"
              : s.status === "PARTIALLY_DELIVERED"
              ? "border-l-blue-400"
              : s.status === "DELIVERED"
              ? "border-l-green-500"
              : "border-l-slate-200";
            return (
              <Link
                key={s.id}
                href={`/inbound/${s.id}`}
                className={`block rounded-lg border border-slate-200 border-l-4 ${accent} bg-white hover:border-slate-300 transition-colors active:bg-slate-50 focus-ring`}
              >
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate font-mono tabular-nums">{s.shipmentNo}</p>
                      <p className="text-xs text-slate-500 tabular-nums truncate">Bill <span className="font-mono text-slate-700">{s.billNo}</span></p>
                    </div>
                    <Badge variant={badge.variant} className="shrink-0">{badge.label}</Badge>
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-xs">
                    <span className="text-slate-500 tabular-nums">Billed {formatDate(s.billDate)}</span>
                    <span className="text-slate-500 font-medium tabular-nums">{s.lineItems.length} items</span>
                    {s.status === "IN_TRANSIT" && (
                      <span className={`ml-auto inline-flex items-center gap-1 font-semibold tabular-nums ${overdue ? "text-red-700" : "text-amber-700"}`}>
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {daysUntil(s.expectedDeliveryDate)}
                      </span>
                    )}
                    {s.status === "DELIVERED" && s.deliveredAt && (
                      <span className="ml-auto text-green-700 font-medium tabular-nums">{formatDate(s.deliveredAt)}</span>
                    )}
                  </div>

                  {s._count.preBookings > 0 && (
                    <div className="mt-1.5">
                      <span className="inline-flex items-center rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-medium text-purple-700 tabular-nums">
                        {s._count.preBookings} pre-booked
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
