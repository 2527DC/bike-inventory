"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Loader2, UserCheck, Phone, Plus, Search, Zap, Link2, X, Truck, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonList } from "@/components/ui/skeleton";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { FilterSheet } from "@/components/filter-sheet";
import { DesktopTable } from "@/components/desktop-table";
import { usePermissions } from "@/lib/use-permissions";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("prebookings");

/** What `POST /api/deliveries/search-zoho` returns per invoice — the fields this form reads. */
interface ZohoInvoiceHit {
  customerName?: string;
  phone?: string;
  salesPerson?: string;
  salesperson_name?: string;
  lineItems?: Array<{ name?: string }>;
}

interface PreBooking {
  id: string;
  customerName: string;
  customerPhone: string | null;
  zohoInvoiceNo: string;
  productName: string;
  salesPerson: string | null;
  status: string;
  expectedDate: string | null;
  fulfilledAt: string | null;
  createdAt: string;
  brand: { name: string } | null;
  createdBy: { name: string };
  matchedShipment: { id: string; shipmentNo: string; expectedDeliveryDate: string; status: string } | null;
}

interface AvailableItem {
  id: string;
  productName: string;
  quantity: number;
  shipment: {
    id: string;
    shipmentNo: string;
    expectedDeliveryDate: string;
    brand: { name: string };
  };
}

type StatusFilter = "ALL" | "WAITING" | "MATCHED" | "FULFILLED" | "CANCELLED";

const STATUS_BADGE: Record<string, { variant: "warning" | "info" | "success" | "default"; label: string }> = {
  WAITING: { variant: "warning", label: "Waiting" },
  MATCHED: { variant: "info", label: "Matched" },
  FULFILLED: { variant: "success", label: "Fulfilled" },
  CANCELLED: { variant: "default", label: "Cancelled" },
};

function daysAgo(dateStr: string) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
  if (diff === 0) return "Today";
  if (diff === 1) return "1 day ago";
  return `${diff} days ago`;
}

function agingColor(dateStr: string) {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
  if (diff >= 15) return "text-red-600 bg-red-50";
  if (diff >= 7) return "text-amber-600 bg-amber-50";
  if (diff >= 3) return "text-blue-600 bg-blue-50";
  return "text-slate-500 bg-slate-50";
}

export default function PreBookingsPage() {
  const { canCreate: canCreateCheck, canApprove: canApproveCheck, canFetch: canFetchCheck } = usePermissions();
  const canCreate = canCreateCheck("deliveries");
  const canMatch = canApproveCheck("deliveries");
  // The Zoho lookup is a fetch: 2 Outbound › Fetch, the tick search-zoho checks for
  // `module: "deliveries"` (plan 1410-per-module-fetch-permissions). Without it the form is
  // filled by hand, exactly as when Zoho has no match.
  const canLookup = canFetchCheck("deliveries");

  const [preBookings, setPreBookings] = useState<PreBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>("WAITING");

  // Create form
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [zohoInvoiceNo, setZohoInvoiceNo] = useState("");
  const [productName, setProductName] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [actionError, setActionError] = useState("");

  // Zoho search
  const [searching, setSearching] = useState(false);

  // Auto match
  const [autoMatching, setAutoMatching] = useState(false);
  const [matchResult, setMatchResult] = useState<string | null>(null);

  // Manual match
  const [manualMatchPb, setManualMatchPb] = useState<PreBooking | null>(null);
  const [availableItems, setAvailableItems] = useState<AvailableItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [matchingItem, setMatchingItem] = useState<string | null>(null);
  const [itemSearch, setItemSearch] = useState("");

  const fetchData = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100" });
    if (filter !== "ALL") params.set("status", filter);

    fetch(`/api/prebookings?${params}`)
      .then((r) => r.json())
      .then((res) => { if (res.success) setPreBookings(res.data.preBookings || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSearchZoho = async () => {
    if (!canLookup || !zohoInvoiceNo.trim()) return;
    setSearching(true);
    setError("");
    // apiTry, not fetch().then(r => r.json()) — an expired session answers HTML.
    const { data, error: searchError } = await apiTry<{ results?: ZohoInvoiceHit[] }>("/api/deliveries/search-zoho", {
      method: "POST",
      json: { module: "deliveries", query: zohoInvoiceNo.trim() },
      timeoutMs: 30_000,
    });
    setSearching(false);

    if (searchError) {
      log.warn("invoice lookup failed", { error: searchError });
      setError(`Search failed (${searchError}). Enter details manually.`);
      return;
    }
    const inv = data?.results?.[0];
    if (!inv) {
      setError("Invoice not found. Enter details manually.");
      return;
    }
    setCustomerName(inv.customerName || "");
    setCustomerPhone(inv.phone || "");
    if (inv.salesPerson || inv.salesperson_name) setSalesPerson(inv.salesPerson || inv.salesperson_name || "");
    if (inv.lineItems && inv.lineItems.length > 0) {
      setProductName(inv.lineItems[0].name || "");
    }
  };

  const handleCreate = async () => {
    if (!customerName || !zohoInvoiceNo || !productName) {
      setError("Customer name, invoice no, and product name are required");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/prebookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone: customerPhone || undefined,
          zohoInvoiceNo,
          productName,
          salesPerson: salesPerson || undefined,
        }),
      }).then((r) => r.json());

      if (res.success) {
        setShowForm(false);
        setCustomerName("");
        setCustomerPhone("");
        setZohoInvoiceNo("");
        setProductName("");
        setSalesPerson("");
        fetchData();
      } else {
        setError(res.error || "Failed");
      }
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoMatch = async () => {
    setAutoMatching(true);
    setMatchResult(null);
    try {
      const res = await fetch("/api/prebookings/match", { method: "POST" }).then((r) => r.json());
      if (res.success) {
        setMatchResult(`Matched ${res.data.matched} of ${res.data.total} waiting pre-bookings`);
        fetchData();
      } else {
        setMatchResult(res.error || "Auto-match failed");
      }
    } catch {
      setMatchResult("Network error");
    } finally {
      setAutoMatching(false);
    }
  };

  const openManualMatch = async (pb: PreBooking) => {
    setManualMatchPb(pb);
    setLoadingItems(true);
    setItemSearch("");
    try {
      const res = await fetch("/api/prebookings/available-items").then((r) => r.json());
      if (res.success) setAvailableItems(res.data || []);
    } catch (e) { setActionError(e instanceof Error ? e.message : "Failed to load items"); }
    finally { setLoadingItems(false); }
  };

  const handleManualMatch = async (lineItemId: string) => {
    if (!manualMatchPb) return;
    setMatchingItem(lineItemId);
    try {
      const res = await fetch(`/api/prebookings/${manualMatchPb.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchLineItemId: lineItemId }),
      }).then((r) => r.json());
      if (res.success) {
        setManualMatchPb(null);
        fetchData();
      } else {
        setActionError(res.error || "Match failed");
      }
    } catch {
      setActionError("Network error");
    } finally {
      setMatchingItem(null);
    }
  };

  const filteredItems = itemSearch
    ? availableItems.filter((it) =>
        it.productName.toLowerCase().includes(itemSearch.toLowerCase()) ||
        it.shipment.brand.name.toLowerCase().includes(itemSearch.toLowerCase()) ||
        it.shipment.shipmentNo.toLowerCase().includes(itemSearch.toLowerCase())
      )
    : availableItems;

  const waitingCount = preBookings.filter((pb) => pb.status === "WAITING").length;

  return (
    <div className="space-y-3.5 pb-8">
      <WorkbenchHeader
        eyebrow="Outbound & Reservations"
        title="Pre-Bookings"
        subtitle="Customer cycle reservations linked to incoming Zoho shipments"
        badge={
          waitingCount > 0 ? (
            <Badge variant="warning" className="tabular-nums">
              {waitingCount} waiting
            </Badge>
          ) : undefined
        }
        actions={
          <>
            {canMatch && filter === "WAITING" && waitingCount > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleAutoMatch()}
                disabled={autoMatching}
                className="min-h-[44px] sm:min-h-[38px] text-amber-800 border-amber-300 bg-white hover:bg-amber-50"
              >
                {autoMatching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Zap className="h-4 w-4 mr-1" aria-hidden="true" />}
                Auto Match
              </Button>
            )}
            {canCreate && !showForm && (
              <Button
                type="button"
                size="sm"
                onClick={() => setShowForm(true)}
                className="min-h-[44px] sm:min-h-[38px] bg-slate-900 hover:bg-slate-800 text-white"
              >
                <Plus className="h-4 w-4 mr-1" aria-hidden="true" /> New pre-booking
              </Button>
            )}
          </>
        }
      />

      {actionError && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError("")} className="underline font-semibold shrink-0 cursor-pointer">
            dismiss
          </button>
        </div>
      )}

      {matchResult && (
        <div role="status" className="bg-blue-50 border border-blue-200 rounded-lg p-2.5">
          <p className="text-xs font-medium text-blue-800">{matchResult}</p>
        </div>
      )}

      {/* Create Form */}
      {showForm && (
        <Card className="border-slate-300 rounded-lg shadow-none bg-white">
          <CardContent className="p-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.04em] text-slate-700">New Pre-Booking</p>

            <div>
              <label htmlFor="pb-invoice" className="block text-xs font-semibold text-slate-700 mb-1">Zoho Invoice No *</label>
              <div className="flex gap-2">
                <Input
                  id="pb-invoice"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={zohoInvoiceNo}
                  onChange={(e) => setZohoInvoiceNo(e.target.value)}
                  placeholder="e.g. 017616"
                  className="min-h-[44px] font-mono"
                  onKeyDown={(e) => e.key === "Enter" && void handleSearchZoho()}
                />
                {canLookup && (
                  <Button
                    type="button"
                    variant="outline"
                    aria-label="Search Zoho invoice"
                    onClick={() => void handleSearchZoho()}
                    disabled={searching}
                    className="shrink-0 min-h-[44px] min-w-[44px]"
                  >
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
                  </Button>
                )}
              </div>
              {canLookup && <p className="text-[11px] text-slate-500 mt-1">Search to auto-fill customer and model from Zoho</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="pb-customer" className="block text-xs font-semibold text-slate-700 mb-1">Customer *</label>
                <Input id="pb-customer" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer full name" className="min-h-[44px]" />
              </div>
              <div>
                <label htmlFor="pb-phone" className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <Input id="pb-phone" type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="10-digit mobile" className="min-h-[44px]" />
              </div>
            </div>

            <div>
              <label htmlFor="pb-salesperson" className="block text-xs font-semibold text-slate-700 mb-1">Sales Person</label>
              <Input id="pb-salesperson" value={salesPerson} onChange={(e) => setSalesPerson(e.target.value)} placeholder="Auto-filled from Zoho" className="min-h-[44px]" />
            </div>

            <div>
              <label htmlFor="pb-product" className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
              <Input
                id="pb-product"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder='e.g. "Hero Sprint 26" or "Firefox Road 700c"'
                className="min-h-[44px]"
              />
            </div>

            {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}

            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1 min-h-[44px]">
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleCreate()}
                disabled={submitting || !customerName || !zohoInvoiceNo || !productName}
                className="flex-1 min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : "Create pre-booking"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter */}
      <search aria-label="Filter pre-bookings">
        <FilterSheet
          groups={[{
            label: "Status",
            value: filter,
            defaultValue: "ALL",
            options: [
              { key: "WAITING", label: STATUS_BADGE.WAITING.label },
              { key: "MATCHED", label: STATUS_BADGE.MATCHED.label },
              { key: "FULFILLED", label: STATUS_BADGE.FULFILLED.label },
              { key: "ALL", label: "All" },
            ],
            onChange: (key) => setFilter(key as StatusFilter),
          }]}
        />
      </search>

      {/* List */}
      {loading ? (
        <SkeletonList count={6} type="card" />
      ) : preBookings.length === 0 ? (
        <div className="text-center py-12">
          <UserCheck className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-400">No pre-bookings found</p>
        </div>
      ) : (
        <>
        <DesktopTable
          className="hidden lg:block"
          rows={preBookings}
          rowKey={(pb) => pb.id}
          emptyText="No pre-bookings found"
          columns={[
            { header: "Customer", cell: (pb) => (
              <div>
                <p className="font-medium text-slate-900">{pb.customerName}</p>
                {pb.salesPerson && <p className="text-[11px] text-slate-400">Sales: {pb.salesPerson}</p>}
              </div>
            ) },
            { header: "Product", cell: (pb) => (
              <div>
                <p className="text-slate-700">{pb.productName}</p>
                {pb.brand && <p className="text-[11px] text-slate-400">{pb.brand.name}</p>}
              </div>
            ) },
            { header: "Invoice", cell: (pb) => <span className="text-slate-500">{pb.zohoInvoiceNo}</span> },
            { header: "Age", cell: (pb) => (pb.status !== "FULFILLED" && pb.status !== "CANCELLED")
              ? <span className={`inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${agingColor(pb.createdAt)}`}><Clock className="h-2.5 w-2.5" />{daysAgo(pb.createdAt)}</span>
              : <span className="text-slate-400">—</span>, className: "whitespace-nowrap" },
            { header: "Status", cell: (pb) => {
              const badge = STATUS_BADGE[pb.status] || { variant: "default" as const, label: pb.status };
              return <Badge variant={badge.variant}>{badge.label}</Badge>;
            } },
            { header: "", className: "text-right", cell: (pb) => (
              <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                {pb.matchedShipment && (
                  <Link href={`/inbound/${pb.matchedShipment.id}`} className="inline-flex items-center gap-1 text-xs text-blue-700 hover:underline">
                    <Truck className="h-3.5 w-3.5" /> {pb.matchedShipment.shipmentNo}
                  </Link>
                )}
                {pb.status === "WAITING" && canMatch && (
                  <button onClick={() => openManualMatch(pb)} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 text-amber-700 text-xs font-medium border border-amber-200 hover:bg-amber-100">
                    <Link2 className="h-3.5 w-3.5" /> Match
                  </button>
                )}
                {pb.customerPhone && (
                  <a href={`https://wa.me/91${pb.customerPhone.replace(/\D/g, "").slice(-10)}`} target="_blank" rel="noopener noreferrer" className="inline-flex p-1.5 rounded-full hover:bg-green-50">
                    <Phone className="h-3.5 w-3.5 text-green-600" />
                  </a>
                )}
              </div>
            ) },
          ]}
        />
        <div className="space-y-2 lg:hidden">
          {preBookings.map((pb) => {
            const badge = STATUS_BADGE[pb.status] || { variant: "default" as const, label: pb.status };
            const active = pb.status !== "FULFILLED" && pb.status !== "CANCELLED";
            const ageDays = Math.floor((Date.now() - new Date(pb.createdAt).getTime()) / 86400000);
            const accent = pb.status === "WAITING" && ageDays >= 15
              ? "border-l-red-500"
              : pb.status === "WAITING"
              ? "border-l-amber-400"
              : pb.status === "MATCHED"
              ? "border-l-blue-400"
              : pb.status === "FULFILLED"
              ? "border-l-green-500"
              : "border-l-slate-200";
            return (
              <div key={pb.id} className={`rounded-lg border border-slate-200 border-l-4 ${accent} bg-white`}>
                <div className="p-3.5">
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex-1 min-w-0 mr-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">{pb.customerName}</p>
                      <p className="text-xs text-slate-600">{pb.productName}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      {active && (
                        <span className={`inline-flex items-center gap-0.5 text-[11px] font-medium px-1.5 py-0.5 rounded-full tabular-nums ${agingColor(pb.createdAt)}`}>
                          <Clock className="h-2.5 w-2.5" aria-hidden="true" /> {daysAgo(pb.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums">Invoice: {pb.zohoInvoiceNo}</span>
                    {pb.brand && <span className="text-[11px] text-slate-500">· {pb.brand.name}</span>}
                    {pb.salesPerson && <span className="text-[11px] text-slate-500">· Sales: {pb.salesPerson}</span>}
                  </div>

                  {/* Matched — show shipment tracking */}
                  {pb.matchedShipment && (
                    <Link href={`/inbound/${pb.matchedShipment.id}`}
                      className="mt-2.5 bg-blue-50 border border-blue-200 rounded-lg p-2.5 min-h-[44px] flex items-center justify-between">
                      <p className="text-xs font-medium text-blue-800 tabular-nums">
                        Matched: <span className="font-mono">{pb.matchedShipment.shipmentNo}</span> ·{" "}
                        ETA: {new Date(pb.matchedShipment.expectedDeliveryDate).toLocaleDateString("en-IN")}
                      </p>
                      <Truck className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                    </Link>
                  )}

                  {/* Waiting — show manual match button */}
                  {pb.status === "WAITING" && canMatch && (
                    <button
                      type="button"
                      onClick={() => void openManualMatch(pb)}
                      className="mt-2.5 w-full min-h-[44px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> Match to Inbound Item
                    </button>
                  )}

                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {new Date(pb.createdAt).toLocaleDateString("en-IN")} by {pb.createdBy.name}
                    </span>
                    {pb.customerPhone && (
                      <a
                        href={`https://wa.me/91${pb.customerPhone.replace(/\D/g, "").slice(-10)}`}
                        aria-label={`WhatsApp ${pb.customerName}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-green-100 hover:bg-green-200"
                      >
                        <Phone className="h-4 w-4 text-green-700" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        </>
      )}

      {/* Manual Match Modal */}
      {manualMatchPb && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-end justify-center">
          <div className="bg-white w-full max-w-lg rounded-t-2xl max-h-[80vh] flex flex-col">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">Match: {manualMatchPb.customerName}</p>
                <p className="text-xs text-slate-500">{manualMatchPb.productName}</p>
              </div>
              <button
                type="button"
                aria-label="Close match modal"
                onClick={() => setManualMatchPb(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-slate-100 rounded-full"
              >
                <X className="h-5 w-5 text-slate-400" aria-hidden="true" />
              </button>
            </div>

            <search aria-label="Search available in-transit items" className="p-3 border-b border-slate-200">
              <Input
                type="search"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                placeholder="Search by product, brand, or shipment…"
                className="text-sm min-h-[44px]"
              />
            </search>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {loadingItems ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-400">No available in-transit items found</p>
                  <p className="text-[10px] text-slate-400 mt-1">Items already matched or delivered won&apos;t appear here</p>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <button key={item.id} onClick={() => handleManualMatch(item.id)}
                    disabled={matchingItem === item.id}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-colors disabled:opacity-50">
                    <p className="text-sm font-medium text-slate-900">{item.productName}</p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                      <span>{item.shipment.brand.name}</span>
                      <span>|</span>
                      <span>{item.shipment.shipmentNo}</span>
                      <span>|</span>
                      <span>Qty: {item.quantity}</span>
                      <span>|</span>
                      <span>ETA: {new Date(item.shipment.expectedDeliveryDate).toLocaleDateString("en-IN")}</span>
                    </div>
                    {matchingItem === item.id && (
                      <p className="text-xs text-blue-600 mt-1">Matching...</p>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
