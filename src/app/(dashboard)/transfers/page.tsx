"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  AlertTriangle,
  Plus,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { SkeletonList } from "@/components/ui/skeleton";
import { ErrorBanner } from "@/components/ui/error-banner";
import { LocationIconBox, LocationPicker } from "@/components/ui/location-badge";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("transfers:mobile-home");

interface WarehouseOption {
  id: string;
  name: string;
  kind: "FLOOR" | "GODOWN";
}

interface WorkspaceTransfer {
  id: string;
  orderNo: string;
  status: string;
  notes: string | null;
  createdAt: string;
  dispatchedAt: string | null;
  receivedAt: string | null;
  missingEscalatedAt: string | null;
  missingEscalationNote: string | null;
  createdBy: { name: string };
  delivery: { id: string; invoiceNo: string; customerName: string } | null;
  fromWarehouse: { id: string; name: string; kind: string } | null;
  toWarehouse: { id: string; name: string; kind: string } | null;
  items: Array<{
    id: string;
    quantity: number;
    receivedQty: number | null;
    product: { id: string; name: string; sku: string };
  }>;
  units: Array<{
    id: string;
    takeInScannedAt: string | null;
    unit: { unitCode: string };
  }>;
}

interface WorkspacePayload {
  pinnedWarehouseId: string | null;
  activeWarehouse: WarehouseOption | null;
  warehouses: WarehouseOption[];
  permissions: { canApprove: boolean; canEdit: boolean; canCreate: boolean };
  toSend: WorkspaceTransfer[];
  takeIn: WorkspaceTransfer[];
  myRequests: WorkspaceTransfer[];
  history: WorkspaceTransfer[];
  managerOpen: WorkspaceTransfer[];
  managerAlerts: WorkspaceTransfer[];
}

type TabKey = "to_send" | "take_in" | "my_requests";

function formatCompactWhen(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  }
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yest.getFullYear() &&
    d.getMonth() === yest.getMonth() &&
    d.getDate() === yest.getDate();
  if (isYesterday) return "Yesterday";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function sumUnits(order: WorkspaceTransfer): number {
  return order.items.reduce((s, i) => s + i.quantity, 0);
}

export default function TransfersPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("to_send");
  const [selectedWhId, setSelectedWhId] = useState<string>("");
  const [data, setData] = useState<WorkspacePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async (whId?: string) => {
    const qs = whId ? `?warehouseId=${encodeURIComponent(whId)}` : "";
    const res = await apiTry<WorkspacePayload>(`/api/transfer-orders/workspace${qs}`);
    if (res.error || !res.data) {
      log.warn("transfer workspace load failed", { error: res.error });
      setError(res.error ?? "Failed to load Stock Transfers");
    } else {
      setData(res.data);
      if (!whId && res.data.activeWarehouse) {
        setSelectedWhId(res.data.activeWarehouse.id);
      }
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const qs = selectedWhId ? `?warehouseId=${encodeURIComponent(selectedWhId)}` : "";
      const res = await apiTry<WorkspacePayload>(`/api/transfer-orders/workspace${qs}`);
      if (cancelled) return;
      if (res.error || !res.data) {
        setError(res.error ?? "Failed to load Stock Transfers");
      } else {
        setData(res.data);
        if (!selectedWhId && res.data.activeWarehouse) {
          setSelectedWhId(res.data.activeWarehouse.id);
          // Smart initial tab: if nothing to send out, open Take In if arriving, else My Requests
          if (res.data.toSend.length === 0) {
            if (res.data.takeIn.length > 0) setTab("take_in");
            else if (res.data.myRequests.length > 0) setTab("my_requests");
          }
        }
        setError(null);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedWhId]);

  const toSendCount = data?.toSend.length ?? 0;
  const takeInCount = data?.takeIn.length ?? 0;
  const myReqCount = data?.myRequests.length ?? 0;
  const isManager = Boolean(data?.permissions.canApprove);
  const managerAlerts = data?.managerAlerts ?? [];
  const managerOpen = data?.managerOpen ?? [];

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-36">
      {/* Compact Mobile Header (No locked-site badge; unpinned Manager/Admin gets a clean site selector) */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <h1 className="text-lg font-semibold tracking-tight text-slate-900">
          Stock Transfers
        </h1>

        {!data?.pinnedWarehouseId && data && data.warehouses.length > 0 && (
          <LocationPicker
            compact
            label="Active location"
            value={selectedWhId}
            options={data.warehouses}
            onChange={(nextId) => {
              setLoading(true);
              setSelectedWhId(nextId);
            }}
          />
        )}
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onRetry={() => {
            setLoading(true);
            void loadWorkspace(selectedWhId);
          }}
          onDismiss={() => setError(null)}
        />
      )}

      {/* ─── SCREEN 5: MANAGER MISSING-CYCLE ALERTS (NO APPROVAL GATE) ─────────────────── */}
      {!loading && isManager && managerAlerts.length > 0 && (
        <div className="space-y-2.5">
          {managerAlerts.map((alert) => {
            const missingCodes = alert.units
              .filter((u) => u.takeInScannedAt === null)
              .map((u) => u.unit.unitCode);
            return (
              <div
                key={alert.id}
                className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="h-5 w-5 text-[#BE123C] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-[#9F1239]">
                      Missing cycle reported
                    </p>
                    <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums break-all">
                      {alert.orderNo}
                      {missingCodes.length > 0 ? ` · ${missingCodes.join(", ")}` : ""}
                    </p>
                    <p className="text-xs text-slate-600">
                      {alert.toWarehouse?.name ?? "Destination"}
                      {alert.missingEscalationNote ? ` · ${alert.missingEscalationNote}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/transfers/${alert.id}`)}
                  className="w-full h-11 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Review &amp; Process</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 3-SEGMENT MOBILE CONTROL (To Send · Take In · My Requests) ────────────────── */}
      <div
        role="tablist"
        aria-label="Stock transfer queues"
        className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-[#F1F5F9] p-1"
      >
        <button
          type="button"
          role="tab"
          id="tab-to-send"
          aria-selected={tab === "to_send"}
          onClick={() => setTab("to_send")}
          className={`relative min-h-[44px] rounded-lg px-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            tab === "to_send"
              ? "bg-white text-slate-900 font-semibold border border-slate-200/80 after:content-[''] after:absolute after:inset-x-3 after:bottom-0 after:border-b-2 after:border-slate-900"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <span>To Send</span>
          {toSendCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                tab === "to_send"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {toSendCount}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          id="tab-take-in"
          aria-selected={tab === "take_in"}
          onClick={() => setTab("take_in")}
          className={`relative min-h-[44px] rounded-lg px-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            tab === "take_in"
              ? "bg-white text-slate-900 font-semibold border border-slate-200/80 after:content-[''] after:absolute after:inset-x-3 after:bottom-0 after:border-b-2 after:border-slate-900"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <span>Take In</span>
          {takeInCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                tab === "take_in"
                  ? "bg-slate-900 text-white"
                  : "bg-[#DBEAFE] text-[#1D4ED8]"
              }`}
            >
              {takeInCount}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          id="tab-my-requests"
          aria-selected={tab === "my_requests"}
          onClick={() => setTab("my_requests")}
          className={`relative min-h-[44px] rounded-lg px-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            tab === "my_requests"
              ? "bg-white text-slate-900 font-semibold border border-slate-200/80 after:content-[''] after:absolute after:inset-x-3 after:bottom-0 after:border-b-2 after:border-slate-900"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <span>My Requests</span>
          {myReqCount > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                tab === "my_requests"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {myReqCount}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <SkeletonList count={3} type="card" />
      ) : (
        <>
          {/* ─── TAB 1: REQUESTS TO SEND (SCREEN 1) ──────────────────────────────────────── */}
          {tab === "to_send" && (
            <section role="tabpanel" aria-labelledby="tab-to-send" className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                Requests to Send
              </p>

              {toSendCount === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white py-10 px-4 text-center space-y-1">
                  <p className="text-sm font-semibold text-slate-700">
                    No stock requests waiting for you
                  </p>
                  <p className="text-xs text-slate-500">
                    When another location requests stock from{" "}
                    {data?.activeWarehouse?.name ?? "here"}, it shows up right here.
                  </p>
                </div>
              ) : (
                data?.toSend.map((order) => {
                  const isBalance = Boolean(order.notes?.startsWith("Balance of "));
                  const totalUnits = sumUnits(order);
                  return (
                    <div
                      key={order.id}
                      onClick={() => router.push(`/transfers/${order.id}`)}
                      className={`relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 space-y-3 cursor-pointer active:bg-slate-50 ${
                        isBalance ? "" : "border-l-[3px] border-l-slate-900"
                      }`}
                    >
                      {/* Top Header: Destination Needs + Consistent Badge */}
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <LocationIconBox kind={order.toWarehouse?.kind} size="xs" />
                            <p className="text-[15px] font-semibold text-slate-900 truncate">
                              {order.toWarehouse?.name ?? "Showroom"} needs
                            </p>
                          </div>
                          {isBalance ? (
                            <span className="rounded border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[#1D4ED8] shrink-0 tabular-nums">
                              {totalUnits} Left
                            </span>
                          ) : order.delivery ? (
                            <span className="rounded border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#B45309] shrink-0">
                              {order.delivery.invoiceNo}
                            </span>
                          ) : (
                            <span className="rounded border border-[#FECDD3] bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#BE123C] shrink-0">
                              New
                            </span>
                          )}
                        </div>

                        {/* Single-line TRF number + timestamp & requester */}
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-800 whitespace-nowrap tabular-nums">
                            {order.orderNo}
                          </span>
                          <span>·</span>
                          <span>{formatCompactWhen(order.createdAt)}</span>
                          <span>·</span>
                          <span>{order.createdBy.name}</span>
                        </div>
                      </div>

                      {/* Requested Items */}
                      <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 text-[13px]"
                          >
                            <span className="text-slate-800 truncate">{item.product.name}</span>
                            <span className="font-mono font-semibold text-slate-900 shrink-0 tabular-nums">
                              ×{item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Full-width 44px Action Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/transfers/${order.id}`);
                        }}
                        className={`w-full h-11 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isBalance
                            ? "border border-slate-300 bg-white hover:bg-slate-50 text-slate-900"
                            : "bg-slate-900 hover:bg-slate-800 text-white"
                        }`}
                      >
                        <span>{isBalance ? "Continue Scan" : "Scan & Send"}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })
              )}
            </section>
          )}

          {/* ─── TAB 2: TAKE IN (ARRIVING CYCLES) ────────────────────────────────────────── */}
          {tab === "take_in" && (
            <section role="tabpanel" aria-labelledby="tab-take-in" className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                Arriving at {data?.activeWarehouse?.name ?? "Your Location"}
              </p>

              {takeInCount === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white py-10 px-4 text-center space-y-1">
                  <p className="text-sm font-semibold text-slate-700">
                    Nothing waiting to Take In
                  </p>
                  <p className="text-xs text-slate-500">
                    Once stock is sent towards your location, scan the arriving cycles here.
                  </p>
                </div>
              ) : (
                data?.takeIn.map((order) => {
                  const totalUnits = order.units.length || sumUnits(order);
                  const matchedUnits = order.units.filter((u) => u.takeInScannedAt !== null).length;
                  const escalated = Boolean(order.missingEscalatedAt);

                  return (
                    <div
                      key={order.id}
                      onClick={() => router.push(`/transfers/${order.id}`)}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 cursor-pointer active:bg-slate-50"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <LocationIconBox kind={order.fromWarehouse?.kind} size="xs" />
                            <p className="text-[15px] font-semibold text-slate-900 truncate">
                              From {order.fromWarehouse?.name ?? "Source"}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tabular-nums shrink-0 ${
                              escalated
                                ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]"
                                : matchedUnits === totalUnits && totalUnits > 0
                                  ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                                  : "border-slate-300 bg-[#F1F5F9] text-slate-700"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                escalated
                                  ? "bg-[#BE123C]"
                                  : matchedUnits === totalUnits && totalUnits > 0
                                    ? "bg-[#059669]"
                                    : "bg-slate-500"
                              }`}
                              aria-hidden="true"
                            />
                            {order.units.length > 0
                              ? `${matchedUnits} / ${totalUnits} Matched`
                              : `${totalUnits} Units`}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-800 whitespace-nowrap">
                            {order.orderNo}
                          </span>
                          <span>·</span>
                          <span>{formatCompactWhen(order.dispatchedAt ?? order.createdAt)}</span>
                        </div>
                      </div>

                      {order.units.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {order.units.map((u) => {
                            const matched = u.takeInScannedAt !== null;
                            return (
                              <span
                                key={u.id}
                                className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-xs font-medium tabular-nums ${
                                  matched
                                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                                    : "border-slate-200 bg-[#F8FAFC] text-slate-700"
                                }`}
                              >
                                {matched && (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                                )}
                                {u.unit.unitCode}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="border-t border-slate-100 pt-2 space-y-1">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-2 text-xs text-slate-700"
                            >
                              <span className="truncate">{item.product.name}</span>
                              <span className="font-mono font-semibold text-slate-900">
                                ×{item.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/transfers/${order.id}`);
                        }}
                        className="w-full h-11 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>{escalated && isManager ? "Review & Process" : "Scan Arriving Cycles"}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })
              )}
            </section>
          )}

          {/* ─── TAB 3: MY REQUESTS (+ RECENT COMPLETED) ─────────────────────────────────── */}
          {tab === "my_requests" && (
            <section role="tabpanel" aria-labelledby="tab-my-requests" className="space-y-4">
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                  Requested for {data?.activeWarehouse?.name ?? "Your Location"}
                </p>

                {myReqCount === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white py-8 px-4 text-center space-y-1">
                    <p className="text-sm font-semibold text-slate-700">
                      No open requests from your location
                    </p>
                    <p className="text-xs text-slate-500">
                      Tap Request Stock below whenever you need cycles brought from another location.
                    </p>
                  </div>
                ) : (
                  data?.myRequests.map((order) => {
                    const onTheWay = order.status === "IN_TRANSIT";
                    const isBalance = Boolean(order.notes?.startsWith("Balance of "));
                    const total = sumUnits(order);
                    return (
                      <div
                        key={order.id}
                        onClick={() => router.push(`/transfers/${order.id}`)}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2 cursor-pointer active:bg-slate-50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <LocationIconBox kind={order.fromWarehouse?.kind} size="xs" />
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              From {order.fromWarehouse?.name ?? "Source"}
                            </p>
                          </div>
                          <span
                            className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] shrink-0 ${
                              onTheWay
                                ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]"
                                : isBalance
                                  ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                                  : "border-slate-300 bg-[#F1F5F9] text-slate-700"
                            }`}
                          >
                            {onTheWay ? "On the Way" : isBalance ? "Balance Open" : "Requested"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-800 whitespace-nowrap">
                            {order.orderNo}
                          </span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {total} {total === 1 ? "unit" : "units"} · {formatCompactWhen(order.createdAt)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Recent Completed History */}
              {(data?.history.length ?? 0) > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                    Recently Completed
                  </p>
                  <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
                    {data?.history.slice(0, 8).map((order) => {
                      const hasShortfall = order.items.some(
                        (i) => i.receivedQty !== null && i.receivedQty < i.quantity
                      );
                      return (
                        <div
                          key={order.id}
                          onClick={() => router.push(`/transfers/${order.id}`)}
                          className="p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#F8FAFC]"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 flex-wrap">
                              <LocationIconBox kind={order.toWarehouse?.kind} size="xs" />
                              <span>{order.toWarehouse?.name ?? "—"}</span>
                              <span className="text-slate-400">←</span>
                              <LocationIconBox kind={order.fromWarehouse?.kind} size="xs" />
                              <span>{order.fromWarehouse?.name ?? "—"}</span>
                            </div>
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {order.orderNo} · {formatCompactWhen(order.receivedAt ?? order.createdAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] ${
                                hasShortfall
                                  ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                                  : "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                              }`}
                            >
                              {hasShortfall ? "Short" : "Completed"}
                            </span>
                            <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ─── SCREEN 5: MANAGER ALL-LOCATIONS OPEN REQUESTS VISIBILITY STRIP ─────────── */}
          {isManager && managerOpen.length > 0 && (
            <section className="space-y-2.5 pt-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                  Open Requests Across Locations
                </span>
                <span className="rounded-full bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                  {managerOpen.length}
                </span>
              </div>

              <div className="space-y-2">
                {managerOpen.map((order) => {
                  const onTheWay = order.status === "IN_TRANSIT";
                  const isBalance = Boolean(order.notes?.startsWith("Balance of "));
                  const total = sumUnits(order);

                  return (
                    <div
                      key={order.id}
                      onClick={() => router.push(`/transfers/${order.id}`)}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-slate-300 active:bg-slate-50"
                    >
                      <div className="min-w-0 space-y-1.5">
                        {/* Stacked full-width route line with Showroom vs Warehouse icons */}
                        <div className="flex items-center gap-1.5 text-[14px] font-semibold text-slate-900 flex-wrap">
                          <LocationIconBox kind={order.toWarehouse?.kind} size="xs" />
                          <span>{order.toWarehouse?.name ?? "—"}</span>
                          <span className="text-slate-400">←</span>
                          <LocationIconBox kind={order.fromWarehouse?.kind} size="xs" />
                          <span>{order.fromWarehouse?.name ?? "—"}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] ${
                              onTheWay
                                ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]"
                                : isBalance
                                  ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]"
                                  : "border-slate-300 bg-[#F1F5F9] text-slate-700"
                            }`}
                          >
                            {onTheWay ? "On the Way" : isBalance ? "Balance Left" : "New"}
                          </span>
                          <span className="font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                            {order.orderNo}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {total} {isBalance ? "left" : total === 1 ? "unit" : "units"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatCompactWhen(order.createdAt)}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* Sticky Thumb-Zone Bottom CTA: Request Stock */}
      {data?.permissions.canCreate !== false && (
        <div className="fixed above-nav left-0 right-0 z-40 border-t border-slate-200 bg-white px-4 py-3 pb-safe">
          <div className="max-w-xl mx-auto">
            <Link
              href="/transfers/new"
              className="w-full h-12 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Request Stock</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
