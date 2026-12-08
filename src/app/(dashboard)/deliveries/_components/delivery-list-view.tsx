"use client";
import { useDebounce } from "@/hooks/use-debounce";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Truck, Phone, MapPin, Package, Search, AlertTriangle, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { getAging, AGING_COLORS, formatINR } from "@/lib/utils";
import { getStatusColor, getStatusLabel } from "@/lib/status-colors";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import type { DeliveryZoneValue } from "@/lib/deliveries/zone";

const log = createLogger("deliveries:list-view");

// Shared by /deliveries/blr, /deliveries/outstation and /deliveries/walkout. Callers pass
// `fetchParams`, `clientFilter` and `detailHref` as stable references (module scope), because
// they are dependencies of the fetch callback — a fresh object per render would refetch forever.
interface DeliveryListViewProps {
  title: string;
  backHref: string;
  fetchUrl: string;
  fetchParams?: Record<string, string>;
  statusFilters: string[];
  clientFilter?: (d: DeliveryItem) => boolean;
  /** Where a row opens. BLR and Outstation lists open their own detail route (plan 1609 R20, A29). */
  detailHref: (id: string) => string;
  showCourier?: boolean;
  showAging?: boolean;
  emptyMessage?: string;
  headerActionHref?: string;
  headerActionLabel?: string;
}

interface DeliveryItem {
  id: string;
  invoiceNo: string;
  invoiceDate: string;
  invoiceAmount: number;
  customerName: string;
  customerPhone: string | null;
  customerArea: string | null;
  status: string;
  scheduledDate: string | null;
  lineItems: Array<{ name: string; quantity: number }> | null;
  salesPerson: string | null;
  courierName?: string | null;
  trackingNo?: string | null;
  deliveredAt?: string | null;
  /** Bangalore / Outstation / null = not chosen (plan 1609 A22). Not tagged on these lists (A23). */
  deliveryZone: DeliveryZoneValue | null;
}

function formatFilterLabel(f: string): string {
  if (f === "ALL") return "All";
  return getStatusLabel(f);
}

export function DeliveryListView({
  title,
  backHref,
  fetchUrl,
  fetchParams,
  statusFilters,
  clientFilter,
  detailHref,
  showCourier = false,
  showAging = true,
  emptyMessage = "No deliveries",
  headerActionHref,
  headerActionLabel,
}: DeliveryListViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const query = useMemo(() => {
    const params = new URLSearchParams({ limit: "100", ...fetchParams });
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (debouncedSearch) params.set("search", debouncedSearch);
    return `${fetchUrl}?${params}`;
  }, [fetchUrl, fetchParams, statusFilter, debouncedSearch]);

  // The last answer, stamped with the query it answers. "Loading" is derived — the answer on
  // hand is not for the current query — so the effect never sets state synchronously
  // (react-hooks/set-state-in-effect), and a stale spinner cannot outlive its request.
  const [result, setResult] = useState<{ query: string; rows: DeliveryItem[]; error: string | null } | null>(null);
  // Search and chip changes can overlap; only the newest request may write the list.
  const requestSeq = useRef(0);

  const fetchData = useCallback(() => {
    const seq = ++requestSeq.current;
    return apiTry<DeliveryItem[]>(query).then((res) => {
      if (seq !== requestSeq.current) return;
      if (res.error || !res.data) {
        log.error("delivery list load failed", { query, status: res.status, isAuth: res.isAuth, error: res.error });
        setResult({ query, rows: [], error: res.error ?? "Could not load deliveries." });
        return;
      }
      const rows = clientFilter ? res.data.filter(clientFilter) : res.data;
      log.debug("delivery list loaded", { query, received: res.data.length, shown: rows.length });
      setResult({ query, rows, error: null });
    });
  }, [query, clientFilter]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const retry = () => {
    setResult(null);
    void fetchData();
  };

  const loading = result?.query !== query;
  const deliveries = loading ? [] : result.rows;
  const error = loading ? null : result.error;
  const hasFilters = statusFilters.length > 0;

  return (
    <div className="space-y-3.5 pb-20">
      <WorkbenchHeader
        eyebrow="Outbound & Deliveries"
        title={title}
        backHref={backHref}
        backLabel="Deliveries"
        badge={
          <Badge variant="default" className="tabular-nums text-xs">
            {deliveries.length}
          </Badge>
        }
        actions={
          headerActionHref && headerActionLabel ? (
            <Link
              href={headerActionHref}
              className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg bg-[#185ad8] hover:bg-[#1047b3] px-3.5 text-xs font-semibold text-white transition-colors focus-ring"
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{headerActionLabel}</span>
            </Link>
          ) : undefined
        }
      />

      {/* Search & Status Filter Chips */}
      <search aria-label={`Search and filter ${title}`} className="space-y-2.5">
        <div className="relative">
          <label htmlFor="delivery-list-search" className="sr-only">
            Search customer or invoice
          </label>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" aria-hidden="true" />
          <input
            id="delivery-list-search"
            name="search"
            type="search"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Search customer name, invoice no, or area…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] lg:min-h-[40px] pl-9 pr-9 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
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

        {hasFilters && (
          <div role="group" aria-label="Delivery status filters" className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
            {statusFilters.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={statusFilter === f}
                onClick={() => setStatusFilter(f)}
                className={`shrink-0 px-3 min-h-[40px] rounded-full text-xs font-semibold transition-colors focus-ring cursor-pointer ${
                  statusFilter === f
                    ? "bg-[#185ad8] text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {formatFilterLabel(f)}
              </button>
            ))}
          </div>
        )}
      </search>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-12 rounded-lg border border-slate-200 bg-white">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" aria-hidden="true" />
        </div>
      ) : error ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50/60 text-center py-10 px-4">
          <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-red-700 mb-3 break-words">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="min-h-[44px] px-4 rounded-lg bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : deliveries.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white text-center py-12 px-4">
          <Truck className="h-8 w-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-500">{emptyMessage}</p>
        </div>
      ) : (
        <>
          {/* Desktop Responsive Table (lg+) */}
          <div
            tabIndex={0}
            role="region"
            aria-label={`${title} table`}
            className="hidden lg:block overflow-x-auto rounded-lg border border-slate-200 bg-white"
          >
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-600 sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3.5">Invoice / Customer</th>
                  <th className="py-2.5 px-3.5">Items</th>
                  <th className="py-2.5 px-3.5">Area / Courier</th>
                  <th className="py-2.5 px-3.5">Status</th>
                  <th className="py-2.5 px-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {deliveries.map((d) => {
                  const aging = showAging ? getAging(d.invoiceDate) : null;
                  const firstItem = d.lineItems?.[0]?.name;
                  const extraCount = (d.lineItems?.length ?? 0) - 1;
                  return (
                    <tr
                      key={d.id}
                      onClick={() => router.push(detailHref(d.id))}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-2.5 px-3.5">
                        <p className="font-mono font-bold text-slate-900 tabular-nums">{d.invoiceNo}</p>
                        <p className="text-slate-600 font-medium">{d.customerName}</p>
                      </td>
                      <td className="py-2.5 px-3.5 max-w-[260px]">
                        <p className="text-slate-800 truncate">
                          {firstItem || "—"}
                          {extraCount > 0 ? ` +${extraCount} more` : ""}
                        </p>
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600">
                        {showCourier
                          ? [d.courierName, d.trackingNo].filter(Boolean).join(" · ") || d.customerArea || "—"
                          : d.customerArea || "—"}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge className={`text-xs ${getStatusColor(d.status)}`}>
                            {getStatusLabel(d.status)}
                          </Badge>
                          {aging && (
                            <Badge className={`text-xs tabular-nums ${AGING_COLORS[aging.level] || ""}`}>
                              {aging.text}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatINR(d.invoiceAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards (< lg) */}
          <div className="lg:hidden space-y-2">
          {deliveries.map((d) => {
            const aging = showAging ? getAging(d.invoiceDate) : null;
            const firstItem = d.lineItems?.[0]?.name;
            const extraCount = (d.lineItems?.length ?? 0) - 1;
            const accent =
              aging?.level === "critical" || d.status === "CANCELLED"
                ? "border-l-red-600"
                : d.status === "DELIVERED" || d.status === "WALK_OUT"
                ? "border-l-green-600"
                : d.status === "OUT_FOR_DELIVERY" || d.status === "IN_TRANSIT" || d.status === "SCHEDULED" || d.status === "PACKED"
                ? "border-l-blue-600"
                : "border-l-amber-500";

            return (
              <Card
                key={d.id}
                className={`cursor-pointer rounded-lg border-slate-200 border-l-4 ${accent} bg-white shadow-none hover:border-slate-300 transition-colors`}
                onClick={() => router.push(detailHref(d.id))}
              >
                <CardContent className="p-3.5">
                  {/* Top row: name + badges */}
                  <div className="flex items-start justify-between mb-1.5 gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {d.customerName}
                      </p>
                      <p className="text-xs font-mono text-slate-600 tabular-nums">{d.invoiceNo}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {aging && (
                        <Badge className={`text-xs tabular-nums ${AGING_COLORS[aging.level] || ""}`}>
                          {aging.text}
                        </Badge>
                      )}
                      <Badge className={`text-xs ${getStatusColor(d.status)}`}>
                        {getStatusLabel(d.status)}
                      </Badge>
                    </div>
                  </div>

                  {/* Area */}
                  {d.customerArea && (
                    <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" /> {d.customerArea}
                    </div>
                  )}

                  {/* Line items */}
                  {firstItem && (
                    <p className="text-xs text-slate-700 mb-1 truncate">
                      <Package className="h-3 w-3 inline mr-1 text-slate-400" aria-hidden="true" />
                      {firstItem}
                      {extraCount > 0 && ` +${extraCount} more`}
                    </p>
                  )}

                  {/* Bottom row: meta + phone */}
                  <div className="flex items-center justify-between mt-1.5 gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap tabular-nums">
                      <span className="font-semibold text-slate-800">{formatINR(d.invoiceAmount)}</span>
                      {d.salesPerson && <span>· {d.salesPerson}</span>}
                      {showCourier ? (
                        <>
                          {d.courierName && <span>· {d.courierName}</span>}
                          {d.trackingNo && <span className="font-mono">· {d.trackingNo}</span>}
                        </>
                      ) : (
                        <>
                          {d.scheduledDate && (
                            <span>
                              · {new Date(d.scheduledDate).toLocaleDateString("en-IN")}
                            </span>
                          )}
                          {d.deliveredAt && (
                            <span>
                              · {new Date(d.deliveredAt).toLocaleDateString("en-IN")}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    {d.customerPhone && (
                      <a
                        href={`tel:${d.customerPhone}`}
                        aria-label={`Call ${d.customerName}`}
                        onClick={(e) => e.stopPropagation()}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-green-100 hover:bg-green-200 text-green-700 shrink-0 focus-ring"
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          </div>
        </>
      )}
    </div>
  );
}

export type { DeliveryItem as DeliveryListItem };
