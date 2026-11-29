"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Plus, ClipboardCheck, AlertTriangle, RotateCcw, ChevronDown, Clock, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ActionConfirmation } from "@/components/ui/action-confirmation";
import { FilterSheet } from "@/components/filter-sheet";
import { usePermissions } from "@/lib/use-permissions";
import { SkeletonList } from "@/components/ui/skeleton";
import { ErrorBanner } from "@/components/ui/error-banner";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
import { apiTry } from "@/lib/api-client";
import { useStores } from "@/hooks/use-sites";
import { createLogger } from "@/lib/logger";

const log = createLogger("stock-audit");

interface StockCountItem {
  id: string;
  countNo: string | null;
  title: string;
  status: string;
  dueDate: string;
  completedAt: string | null;
  createdAt: string;
  notes: string | null;
  totalItems: number;
  countedItems: number;
  assignedTo: { name: string };
  /** Built by the API so every screen words the three scope states identically (section 5.1). */
  scopeLabel: string;
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: "warning",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  APPROVED: "success",
  REJECTED: "danger",
};

interface ResetResult {
  warehouse: string;
  products: number;
  unitsCleared: number;
  holdsReleased: number;
  unitRecordsReset: number;
}

/**
 * Reset one warehouse before its unit-level audit (plan 1709, R11, Q43). Approvers only — the
 * button is cosmetic, `POST /api/stock-reset/warehouse` re-checks `stock_audit.approve`.
 * Store → warehouse → type RESET_STOCK → Reset. Nothing is sent until all three are chosen.
 */
function WarehouseResetCard() {
  const { stores, loading, error: storesError } = useStores();
  const [open, setOpen] = useState(false);
  const [storeId, setStoreId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResetResult | null>(null);

  const store = stores.find((s) => s.id === storeId) ?? null;
  const warehouse = store?.warehouses.find((w) => w.id === warehouseId) ?? null;
  const ready = !!warehouse && typed === "RESET_STOCK" && !busy;

  const reset = async () => {
    if (!warehouse) return;
    setBusy(true);
    setError("");
    const { data, error: err } = await apiTry<ResetResult>("/api/stock-reset/warehouse", {
      method: "POST",
      json: { warehouseId: warehouse.id, confirm: "RESET_STOCK" },
      timeoutMs: 70_000,
    });
    setBusy(false);
    if (err || !data) {
      log.error("warehouse reset failed", { warehouseId: warehouse.id, message: err ?? "empty response" });
      setError(err ?? "Reset failed");
      return;
    }
    log.info("warehouse reset", { warehouseId: warehouse.id, products: data.products });
    setResult(data);
    setTyped("");
  };

  return (
    <div className="rounded-lg border border-red-200 border-l-4 border-l-red-600 bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-semibold text-red-700 hover:bg-red-50/40 focus-ring rounded-lg cursor-pointer"
        aria-expanded={open}
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        <span className="flex-1 text-left">Reset a warehouse for a unit-level audit</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-red-100">
          <p className="text-xs text-slate-600">
            Sets every product in the chosen warehouse to 0, releases its holds, empties its bins and clears its unit
            records. Then count it again with a new audit — assembled and unassembled per product.
          </p>

          {storesError && <p className="text-xs text-red-600">{storesError}</p>}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1.5">1 · Store</p>
            <div className="flex flex-wrap gap-1.5">
              {loading ? (
                <span className="text-xs text-slate-400">Loading…</span>
              ) : (
                stores.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setStoreId(s.id); setWarehouseId(""); setResult(null); }}
                    className={`px-3 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
                      storeId === s.id ? "bg-[#185ad8] text-white" : "bg-[#f0f4fa] text-[#18283e] hover:bg-[#dbe7ff]"
                    }`}
                  >
                    {s.name}
                  </button>
                ))
              )}
            </div>
          </div>

          {store && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1.5">2 · Warehouse</p>
              <div className="flex flex-wrap gap-1.5">
                {store.warehouses.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => { setWarehouseId(w.id); setResult(null); }}
                    className={`px-3 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
                      warehouseId === w.id ? "bg-[#185ad8] text-white" : "bg-[#f0f4fa] text-[#18283e] hover:bg-[#dbe7ff]"
                    }`}
                  >
                    {w.name} <span className="opacity-70">· {w.kind === "FLOOR" ? "Floor" : "Godown"}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {warehouse && !result && (
            <div>
              <label htmlFor="reset-confirm" className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1.5 block">
                3 · Type RESET_STOCK to reset {warehouse.name}
              </label>
              <input
                id="reset-confirm"
                value={typed}
                onChange={(e) => setTyped(e.target.value.trim())}
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 min-h-[44px] text-sm font-mono"
                placeholder="RESET_STOCK"
              />
              <button
                type="button"
                onClick={() => void reset()}
                disabled={!ready}
                className="mt-2 w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white min-h-[48px] rounded-lg text-sm font-semibold disabled:opacity-50 focus-ring cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> {busy ? "Resetting…" : `Reset ${warehouse.name}`}
              </button>
            </div>
          )}

          {error && <p className="text-xs text-red-600">{error}</p>}

          {result && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-2.5 space-y-2">
              <p className="text-xs text-green-800 tabular-nums">
                {result.warehouse} reset: {result.unitsCleared} stock cleared across {result.products} products
                {result.holdsReleased ? `, ${result.holdsReleased} held released` : ""}, {result.unitRecordsReset} unit records cleared.
              </p>
              <Link
                href="/stock-audit/new"
                className="w-full flex items-center justify-center gap-2 bg-[#185ad8] hover:bg-[#1047b3] text-white min-h-[44px] rounded-lg text-sm font-medium focus-ring"
              >
                <Plus className="h-4 w-4" /> Start unit-level audit for this warehouse
              </Link>
              <p className="text-[11px] text-slate-500">Choose {store?.name} · {result.warehouse} on the next screen.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function StockAuditPage() {
  const { canCreate: canCreateCheck, canApprove: canApproveCheck } = usePermissions();
  const canCreate = canCreateCheck("stock_audit");
  const canReset = canApproveCheck("stock_audit");
  const [counts, setCounts] = useState<StockCountItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [confirmation, setConfirmation] = useState<{
    type: "success" | "warning" | "error" | "info";
    title: string;
    referenceId: string;
    items?: Array<{ label: string; value: string }>;
    details?: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Inside the async function, not in the effect body: calling setState synchronously
    // during an effect triggers a cascading render, which react-hooks/set-state-in-effect
    // flags as an error. (It was an error here before this change too.)
    (async () => {
      setLoading(true);
      setLoadError("");
      const q = filter !== "ALL" ? `?status=${filter}` : "";
      // apiTry, not raw fetch (CLAUDE.md). The old `.catch(() => {})` swallowed everything,
      // so an expired session left the page reading "No stock audits found" — which says
      // "you have none" when it means "you are signed out".
      const { data, error } = await apiTry<StockCountItem[]>(`/api/stock-counts${q}`);
      if (cancelled) return;
      if (error) {
        log.error("could not load stock audits", { message: error });
        setLoadError(error);
      } else {
        setCounts(data ?? []);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [filter]);

  // Sort: overdue first, then by created date desc
  const sortedCounts = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return [...counts].sort((a, b) => {
      const aOverdue = ["PENDING", "IN_PROGRESS"].includes(a.status) && new Date(a.dueDate) < now;
      const bOverdue = ["PENDING", "IN_PROGRESS"].includes(b.status) && new Date(b.dueDate) < now;
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [counts]);

  const isOverdue = (c: StockCountItem) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return ["PENDING", "IN_PROGRESS"].includes(c.status) && new Date(c.dueDate) < now;
  };

  const activeCount = counts.filter((c) => c.status === "PENDING" || c.status === "IN_PROGRESS").length;
  const completedCount = counts.filter((c) => c.status === "COMPLETED").length;
  const approvedCount = counts.filter((c) => c.status === "APPROVED").length;
  const overdueCount = counts.filter(isOverdue).length;

  return (
    <div className="space-y-3.5 pb-8">
      <WorkbenchHeader
        eyebrow="Stock Audit & Verification"
        title="Stock Audit"
        subtitle="Bin-level physical counts, unit condition verification, and variance sign-off"
        actions={
          canCreate ? (
            <>
              <Link
                href="/stock-audit/brand-count"
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-900 px-3.5 rounded-lg text-xs font-semibold transition-colors focus-ring"
              >
                <span>Brand Count</span>
              </Link>
              <Link
                href="/stock-audit/new"
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 bg-[#185ad8] hover:bg-[#1047b3] text-white px-3.5 rounded-lg text-xs font-semibold transition-colors focus-ring"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Audit</span>
              </Link>
            </>
          ) : undefined
        }
      />

      {!loading && !loadError && counts.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <KpiTile
            label="Active Counts"
            value={activeCount.toLocaleString("en-IN")}
            hint="Pending & in progress"
            tone="info"
            icon={<Clock className="h-4 w-4" />}
          />
          <KpiTile
            label="Awaiting Review"
            value={completedCount.toLocaleString("en-IN")}
            hint="Ready for sign-off"
            tone={completedCount > 0 ? "warning" : "neutral"}
            icon={<ClipboardCheck className="h-4 w-4" />}
          />
          <KpiTile
            label="Approved"
            value={approvedCount.toLocaleString("en-IN")}
            hint="Verified sheets"
            tone="success"
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
          <KpiTile
            label="Overdue"
            value={overdueCount.toLocaleString("en-IN")}
            hint="Past due date"
            tone={overdueCount > 0 ? "danger" : "neutral"}
            icon={<AlertTriangle className="h-4 w-4" />}
          />
        </div>
      )}

      {canReset && <WarehouseResetCard />}

      <search aria-label="Filter stock audits">
        <FilterSheet
          groups={[{
            label: "Status",
            value: filter,
            defaultValue: "ALL",
            options: [
              { key: "ALL", label: "All" },
              { key: "PENDING", label: "Pending" },
              { key: "IN_PROGRESS", label: "In Progress" },
              { key: "COMPLETED", label: "Completed" },
              { key: "APPROVED", label: "Approved" },
              { key: "REJECTED", label: "Rejected" },
            ],
            onChange: (key) => setFilter(key),
          }]}
        />
      </search>

      {loadError && (
        <ErrorBanner
          message={loadError}
          onRetry={() => setFilter((f) => f)}
          onDismiss={() => setLoadError("")}
        />
      )}

      {loading ? (
        <SkeletonList count={6} type="card" />
      ) : loadError ? null : sortedCounts.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white text-center py-12 px-4">
          <ClipboardCheck className="h-10 w-10 text-slate-300 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-500">No stock audits found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedCounts.map((c) => {
            const progress = c.totalItems > 0 ? Math.round((c.countedItems / c.totalItems) * 100) : 0;
            const overdue = isOverdue(c);
            const accent = overdue || c.status === "REJECTED"
              ? "border-l-red-600"
              : c.status === "PENDING"
              ? "border-l-amber-500"
              : c.status === "IN_PROGRESS"
              ? "border-l-blue-600"
              : c.status === "COMPLETED" || c.status === "APPROVED"
              ? "border-l-green-600"
              : "border-l-slate-300";
            return (
              <Link
                key={c.id}
                href={`/stock-audit/${c.id}`}
                className={`block rounded-lg border border-slate-200 border-l-4 ${accent} bg-white hover:border-slate-300 transition-colors active:bg-slate-50 focus-ring`}
              >
                <div className="p-3.5">
                  <div className="flex items-start justify-between mb-1 gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {c.countNo && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-slate-700 tabular-nums shrink-0">
                            {c.countNo}
                          </span>
                        )}
                        <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                        {overdue && (
                          <Badge variant="danger" className="shrink-0 flex items-center gap-0.5 text-xs px-1.5 py-0.5">
                            <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" /> Overdue
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Assigned: <span className="font-medium text-slate-700">{c.assignedTo.name}</span>{" "}
                        <span className="tabular-nums">· Due: {new Date(c.dueDate).toLocaleDateString("en-IN")}</span>
                        {c.scopeLabel && <span> · {c.scopeLabel}</span>}
                      </p>
                    </div>
                    <Badge variant={STATUS_STYLE[c.status] as "warning" | "info" | "success" | "danger"}>
                      {c.status === "IN_PROGRESS" ? "In Progress" : c.status.charAt(0) + c.status.slice(1).toLowerCase()}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2.5 mt-2.5">
                    <div className="flex-1 bg-slate-200 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-all ${
                          progress === 100 ? "bg-green-600" : progress > 0 ? "bg-blue-600" : "bg-slate-300"
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                      {c.countedItems}/{c.totalItems}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <ActionConfirmation
        open={!!confirmation}
        onClose={() => setConfirmation(null)}
        type={confirmation?.type || "success"}
        title={confirmation?.title || ""}
        referenceId={confirmation?.referenceId || ""}
        items={confirmation?.items}
        details={confirmation?.details}
      />
    </div>
  );
}
