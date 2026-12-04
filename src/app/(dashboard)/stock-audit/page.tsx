"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Headphones,
  Lock,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SkeletonList } from "@/components/ui/skeleton";
import { ErrorBanner } from "@/components/ui/error-banner";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { BinLabelSheet } from "@/components/bins/bin-label-sheet";
import { useStores } from "@/hooks/use-sites";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("stock-audit:dashboard");

interface ResetResult {
  warehouse: string;
  products: number;
  unitsCleared: number;
  holdsReleased: number;
  unitRecordsReset: number;
}

function formatINR(val: number): string {
  const sign = val < 0 ? "-" : val > 0 ? "+" : "";
  return `${sign}₹${Math.abs(val).toLocaleString("en-IN")}`;
}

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
      log.error("warehouse reset failed", { warehouseId: warehouse.id, message: err ?? "empty" });
      setError(err ?? "Reset failed");
      return;
    }
    setResult(data);
    setTyped("");
  };

  return (
    <div className="rounded-xl border border-red-200 border-l-4 border-l-red-600 bg-red-50/30">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-3.5 min-h-[46px] text-xs font-bold text-red-700 hover:bg-red-50/60 focus-ring rounded-xl cursor-pointer"
        aria-expanded={open}
      >
        <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="flex-1 text-left">Reset Warehouse Stock (Admin Danger Zone)</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-2 space-y-3 border-t border-red-200/70 bg-white rounded-b-xl">
          <p className="text-xs text-slate-600">
            Sets every product in the chosen warehouse to 0, releases holds, empties bins, and
            retires live unit records as RESET before a fresh opening/unit-level audit.
          </p>
          {storesError && <p className="text-xs text-red-600">{storesError}</p>}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1.5">
              1 · Store
            </p>
            <div className="flex flex-wrap gap-1.5">
              {loading ? (
                <span className="text-xs text-slate-400">Loading…</span>
              ) : (
                stores.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStoreId(s.id);
                      setWarehouseId("");
                      setResult(null);
                    }}
                    className={`px-3 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
                      storeId === s.id
                        ? "bg-[#185ad8] text-white"
                        : "bg-slate-100 text-slate-800 hover:bg-slate-200"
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
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1.5">
                2 · Warehouse
              </p>
              <div className="flex flex-wrap gap-1.5">
                {store.warehouses.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      setWarehouseId(w.id);
                      setResult(null);
                    }}
                    className={`px-3 min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
                      warehouseId === w.id
                        ? "bg-[#185ad8] text-white"
                        : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                    }`}
                  >
                    {w.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {warehouse && !result && (
            <div>
              <label
                htmlFor="reset-confirm"
                className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1.5 block"
              >
                3 · Type RESET_STOCK to reset {warehouse.name}
              </label>
              <input
                id="reset-confirm"
                value={typed}
                onChange={(e) => setTyped(e.target.value.trim())}
                autoCapitalize="characters"
                autoComplete="off"
                placeholder="RESET_STOCK"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 min-h-[44px] text-sm font-mono"
              />
              <button
                type="button"
                onClick={() => void reset()}
                disabled={!ready}
                className="mt-2 w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white min-h-[46px] rounded-lg text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? "Resetting…" : `Reset ${warehouse.name}`}</span>
              </button>
            </div>
          )}
          {error && <p className="text-xs text-red-600">{error}</p>}
          {result && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              {result.warehouse} reset complete ({result.unitsCleared} stock cleared).{" "}
              <Link href="/stock-audit/new" className="underline font-bold">
                Start warehouse audit →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface DashboardPayload {
  tier: "admin" | "manager" | "auditor";
  roleName: string;
  permissions: {
    canCreate: boolean;
    canApprove: boolean;
    canCorrectStock: boolean;
    canViewCost: boolean;
    canEditBins: boolean;
    canResetWarehouse: boolean;
  };
  auditorView?: {
    personalStats: {
      pendingBinsCount: number;
      binsSavedTodayCount: number;
      queuedMovesCount: number;
      openAuditsCount: number;
    };
    heroAudit: {
      id: string;
      countNo: string | null;
      title: string;
      status: string;
      dueDate: string;
      rejectionReason: string | null;
      warehouseName: string;
      isMultiBin: boolean;
      totalBins: number;
      savedBins: number;
      remainingBins: Array<{
        id: string;
        code: string;
        name: string;
        floor: string | null;
        zone: string | null;
        directions: string | null;
        ruleSummary: string;
      }>;
    } | null;
    otherAssignedAudits: Array<{
      id: string;
      countNo: string | null;
      title: string;
      status: string;
      dueDate: string;
      warehouseName: string;
      totalBins: number;
      savedBins: number;
    }>;
    postAuditMoves: Array<{
      id: string;
      auditId: string;
      auditRef: string;
      scannedCode: string;
      productName: string;
      quantity: number;
      foundInBinCode: string;
      homeBinCode: string | null;
      homeBinFloor: string | null;
    }>;
    recentSubmitted: Array<{
      id: string;
      countNo: string | null;
      title: string;
      status: string;
      completedAt: string | null;
      warehouse: { name: string } | null;
    }>;
  };
  kpis?: {
    iraPercent: number;
    netShrinkageInr: number | null;
    awaitingReviewCount: number;
    liveFloorCount: number;
    pendingMovesCount: number;
    agingBinsCount: number;
    overdueCount: number;
    openHelpCount: number;
  };
  siteCoverage?: Array<{
    warehouseId: string;
    warehouseName: string;
    storeName: string;
    kind: string;
    totalBins: number;
    verifiedBins30d: number;
    latestStatus: string | null;
    latestAuditId: string | null;
    latestBinsSaved: number;
    latestBinsTotal: number;
    varianceUnits: number;
    varianceInr: number | null;
  }>;
  awaitingReview?: Array<{
    id: string;
    countNo: string | null;
    title: string;
    warehouseName: string;
    auditorName: string;
    isManagerEscalated: boolean;
    totalBins: number;
    savedBins: number;
    missingUnits: number;
    surplusUnits: number;
    wrongBinCount: number;
    queuedMovesCount: number;
    netVarianceInr: number | null;
  }>;
  liveFloorAudits?: Array<{
    id: string;
    countNo: string | null;
    title: string;
    status: string;
    dueDate: string;
    isOverdue: boolean;
    auditorName: string;
    warehouseName: string;
    totalBins: number;
    savedBins: number;
    countedItems: number;
    totalItems: number;
  }>;
  openHelpRequests?: Array<{
    id: string;
    recordId: string;
    recordRef: string | null;
    requesterName: string;
    reason: string;
    screenshotUrl: string | null;
    audioUrl: string | null;
    createdAt: string;
  }>;
  liveBinMap?: {
    warehouseId: string;
    warehouseName: string;
    auditRef: string | null;
    bins: Array<{
      id: string;
      code: string;
      floor: string | null;
      state: "SAVED" | "SCANNING" | "MISPLACED" | "PENDING";
    }>;
  } | null;
  topVariances?: Array<{
    productId: string;
    name: string;
    sku: string;
    brand: string | null;
    netUnits: number;
    netInr: number | null;
  }>;
  allAudits?: Array<{
    id: string;
    countNo: string | null;
    title: string;
    status: string;
    dueDate: string;
    isOverdue: boolean;
    auditorName: string;
    warehouseName: string;
    isMultiBin: boolean;
    totalBins: number;
    savedBins: number;
    countedItems: number;
    totalItems: number;
    queuedMisplacedCount: number;
    netUnits: number;
    netVarianceInr: number | null;
  }>;
}

export default function StockAuditPage() {
  const [payload, setPayload] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [showBinLabels, setShowBinLabels] = useState(false);

  const loadDashboard = useCallback(async (whId = warehouseFilter) => {
    setLoading(true);
    setLoadError("");
    const q = whId ? `?warehouseId=${encodeURIComponent(whId)}` : "";
    const { data, error } = await apiTry<DashboardPayload>(`/api/stock-counts/dashboard${q}`);
    if (error || !data) {
      log.error("stock audit dashboard load failed", { message: error });
      setLoadError(error ?? "Could not load stock audit dashboard");
      setLoading(false);
      return;
    }
    setPayload(data);
    setLoading(false);
  }, [warehouseFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboard(warehouseFilter);
  }, [loadDashboard, warehouseFilter]);

  if (loading && !payload) {
    return (
      <div className="space-y-3.5 pb-10">
        <SkeletonList count={5} type="card" />
      </div>
    );
  }

  if (loadError || !payload) {
    return (
      <div className="py-6">
        <ErrorBanner
          message={loadError || "Failed to load dashboard"}
          onRetry={() => void loadDashboard(warehouseFilter)}
        />
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TIER 3 — FLOOR AUDITOR / EXECUTOR DASHBOARD (Mobile PWA First, Zero Clutter)
  // ═══════════════════════════════════════════════════════════════════════════
  if (payload.tier === "auditor" && payload.auditorView) {
    const { personalStats, heroAudit, otherAssignedAudits, postAuditMoves, recentSubmitted } =
      payload.auditorView;
    const heroPct =
      heroAudit && heroAudit.totalBins > 0
        ? Math.round((heroAudit.savedBins / heroAudit.totalBins) * 100)
        : 0;

    return (
      <div className="space-y-4 pb-16">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#185ad8]">
              Warehouse Floor · {payload.roleName}
            </p>
            <h1 className="text-xl font-extrabold text-slate-900">My Stock Audit</h1>
          </div>
          <div className="flex items-center gap-2">
            {payload.permissions.canCreate && (
              <Link
                href="/stock-audit/new"
                className="min-h-[42px] px-3 rounded-xl bg-[#185ad8] hover:bg-[#1047b3] text-xs font-bold text-white inline-flex items-center gap-1.5"
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>+ Start</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => void loadDashboard()}
              aria-label="Refresh my audits"
              className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 inline-flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Hero Active Audit Card */}
        {heroAudit ? (
          <div className="rounded-2xl border-2 border-[#185ad8] bg-white p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#185ad8]">
                {heroAudit.status === "REJECTED"
                  ? "Returned · Recount Needed"
                  : heroAudit.status === "IN_PROGRESS"
                    ? "Due Today · In Progress"
                    : "Assigned · Ready to Scan"}
              </span>
              {heroAudit.countNo && (
                <span className="font-mono text-xs font-bold text-slate-500">
                  {heroAudit.countNo}
                </span>
              )}
            </div>

            <div>
              <h2 className="text-base font-extrabold text-slate-900">{heroAudit.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {heroAudit.warehouseName} · Due{" "}
                {new Date(heroAudit.dueDate).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })}
              </p>
            </div>

            {heroAudit.rejectionReason && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <strong>Supervisor Note:</strong> {heroAudit.rejectionReason}
              </div>
            )}

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                <span className="text-slate-900">
                  {heroAudit.savedBins} / {heroAudit.totalBins} Bins Scanned ({heroPct}%)
                </span>
                <span className="text-slate-500">
                  {Math.max(0, heroAudit.totalBins - heroAudit.savedBins)} left
                </span>
              </div>
              <progress
                value={heroAudit.savedBins}
                max={Math.max(1, heroAudit.totalBins)}
                aria-label="Active audit bin progress"
                className="w-full h-2.5 rounded-full overflow-hidden accent-[#185ad8]"
              />
            </div>

            <Link
              href={`/stock-audit/${heroAudit.id}`}
              className="w-full min-h-[50px] rounded-xl bg-[#185ad8] hover:bg-[#1047b3] text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              <span>Scan Next Bin Barcode →</span>
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2">
            <CheckCircle2 className="h-9 w-9 text-emerald-500 mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-900">No open stock audits assigned to you</p>
            <p className="text-xs text-slate-500">
              You are all caught up! Any newly assigned warehouse bin audit will appear right here.
            </p>
          </div>
        )}

        {/* Personal Shift Pills */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
            <p className="text-lg font-extrabold text-slate-900 tabular-nums">
              {personalStats.pendingBinsCount}
            </p>
            <p className="text-[11px] font-semibold text-slate-500">Bins Left</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
            <p className="text-lg font-extrabold text-emerald-700 tabular-nums">
              {personalStats.binsSavedTodayCount}
            </p>
            <p className="text-[11px] font-semibold text-slate-500">Saved Today</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
            <p className="text-lg font-extrabold text-amber-700 tabular-nums">
              {personalStats.queuedMovesCount}
            </p>
            <p className="text-[11px] font-semibold text-slate-500">Post-Audit Moves</p>
          </div>
        </div>

        {/* Remaining Bins to Scan */}
        {heroAudit && heroAudit.remainingBins.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h3 className="text-sm font-extrabold text-slate-900">
              Remaining Bins to Scan ({heroAudit.remainingBins.length})
            </h3>
            <div className="divide-y divide-slate-100">
              {heroAudit.remainingBins.slice(0, 12).map((b) => (
                <div
                  key={b.id}
                  className="py-2.5 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">
                      Bin <span className="font-mono">{b.code}</span>
                      {b.floor ? ` · ${b.floor}` : ""}
                      {b.zone ? ` · ${b.zone}` : ""}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                      <Lock className="h-3 w-3 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>{b.ruleSummary}</span>
                    </p>
                  </div>
                  <Link
                    href={`/stock-audit/${heroAudit.id}`}
                    className="shrink-0 min-h-[36px] px-3 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-[#185ad8] inline-flex items-center"
                  >
                    Scan
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Post-Audit Move Queue */}
        {postAuditMoves.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 space-y-2.5">
            <h3 className="text-sm font-extrabold text-slate-900">
              Post-Audit Move Queue ({postAuditMoves.length})
            </h3>
            <div className="space-y-2">
              {postAuditMoves.map((m) => (
                <Link
                  key={m.id}
                  href={`/stock-audit/${m.auditId}`}
                  className="block rounded-xl border border-amber-200 bg-white p-3 hover:border-amber-400"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 truncate">{m.productName}</p>
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      {m.scannedCode}
                    </span>
                  </div>
                  <p className="text-xs text-amber-900 font-semibold mt-1">
                    Pick <span className="font-mono">{m.foundInBinCode}</span> → Drop{" "}
                    <span className="font-mono">{m.homeBinCode ?? "Home Bin"}</span>
                    {m.homeBinFloor ? ` (${m.homeBinFloor})` : ""}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Other Assigned Audits */}
        {otherAssignedAudits.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Other Assigned Audits
            </h3>
            {otherAssignedAudits.map((a) => (
              <Link
                key={a.id}
                href={`/stock-audit/${a.id}`}
                className="flex items-center justify-between py-2 border-t border-slate-100 first:border-t-0"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">{a.title}</p>
                  <p className="text-[11px] text-slate-500">{a.warehouseName}</p>
                </div>
                <span className="text-xs font-bold text-[#185ad8] tabular-nums">
                  {a.savedBins}/{a.totalBins} Bins →
                </span>
              </Link>
            ))}
          </div>
        )}

        {/* Recently Submitted */}
        {recentSubmitted.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Recently Submitted
            </h3>
            {recentSubmitted.map((r) => (
              <Link
                key={r.id}
                href={`/stock-audit/${r.id}`}
                className="flex items-center justify-between py-1.5 text-xs"
              >
                <span className="font-medium text-slate-700 truncate">{r.title}</span>
                <Badge variant="success">
                  {r.status === "APPROVED" ? "Approved" : "In Review"}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TIER 1 (ADMIN / EXECUTIVE) & TIER 2 (MANAGER / SUPERVISOR) DASHBOARDS
  // ═══════════════════════════════════════════════════════════════════════════
  const isAdmin = payload.tier === "admin";
  const kpis = payload.kpis!;
  const siteCoverage = payload.siteCoverage ?? [];
  const awaitingReview = payload.awaitingReview ?? [];
  const openHelpRequests = payload.openHelpRequests ?? [];
  const liveBinMap = payload.liveBinMap ?? null;
  const topVariances = payload.topVariances ?? [];
  const allAudits = payload.allAudits ?? [];

  return (
    <div className="space-y-4 pb-12">
      <WorkbenchHeader
        eyebrow={
          isAdmin
            ? `Executive Stock Audit Control · ${payload.roleName}`
            : `Supervisor Audit Hub · ${payload.roleName}`
        }
        title={isAdmin ? "Stock Audit · Admin" : "Stock Audit · Manager"}
        subtitle={
          isAdmin
            ? "Network inventory accuracy, financial shrinkage valuation, and final stock correction sign-off"
            : "Live floor bin progress, operator help alerts, variance review, and post-audit relocations"
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {siteCoverage.length > 1 && (
              <select
                aria-label="Filter by site"
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                className="min-h-[42px] sm:min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800"
              >
                <option value="">All {siteCoverage.length} Sites</option>
                {siteCoverage.map((s) => (
                  <option key={s.warehouseId} value={s.warehouseId}>
                    {s.warehouseName}
                  </option>
                ))}
              </select>
            )}

            {isAdmin && payload.permissions.canEditBins && (
              <Link
                href="/bins"
                className="min-h-[42px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 text-xs font-semibold text-slate-800"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#185ad8]" aria-hidden="true" />
                <span>Home Bin Rules</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setShowBinLabels(true)}
              className="min-h-[42px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 text-[#185ad8]" aria-hidden="true" />
              <span>Print Bin Barcodes</span>
            </button>

            {payload.permissions.canCreate && (
              <Link
                href="/stock-audit/new"
                className="min-h-[42px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#185ad8] hover:bg-[#1047b3] px-3.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAdmin ? "Schedule Audit" : "Assign Audit"}</span>
              </Link>
            )}
          </div>
        }
      />

      {/* 4 Role-Specific KPI Cards (2x2 on Mobile PWA, 4-col on Desktop) */}
      {isAdmin ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-emerald-600 text-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
              IRA Accuracy
            </p>
            <p className="text-2xl font-extrabold tabular-nums mt-0.5">{kpis.iraPercent}%</p>
            <p className="text-[11px] text-emerald-100 mt-0.5">Verified system vs physical</p>
          </div>

          <div className="rounded-2xl bg-red-600 text-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-red-100">
              {kpis.netShrinkageInr !== null ? "Shrinkage / Variance" : "Pending Sign-Offs"}
            </p>
            <p className="text-2xl font-extrabold tabular-nums mt-0.5">
              {kpis.netShrinkageInr !== null
                ? formatINR(kpis.netShrinkageInr)
                : kpis.awaitingReviewCount}
            </p>
            <p className="text-[11px] text-red-100 mt-0.5">Pending write-off impact</p>
          </div>

          <div className="rounded-2xl bg-amber-500 text-slate-950 p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-950/80">
              Ready to Apply
            </p>
            <p className="text-2xl font-extrabold tabular-nums mt-0.5">
              {kpis.awaitingReviewCount}
            </p>
            <p className="text-[11px] text-amber-950/80 mt-0.5">Needs final stock apply</p>
          </div>

          <div className="rounded-2xl bg-slate-700 text-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Aging Bins (&gt;30d)
            </p>
            <p className="text-2xl font-extrabold tabular-nums mt-0.5">{kpis.agingBinsCount}</p>
            <p className="text-[11px] text-slate-300 mt-0.5">Un-audited in last 30 days</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-amber-500 text-slate-950 p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-950/80">
              To Review
            </p>
            <p className="text-2xl font-extrabold tabular-nums mt-0.5">
              {kpis.awaitingReviewCount}
            </p>
            <p className="text-[11px] text-amber-950/80 mt-0.5">Self-approval blocked</p>
          </div>

          <div className="rounded-2xl bg-[#185ad8] text-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
              Live Floor
            </p>
            <p className="text-2xl font-extrabold tabular-nums mt-0.5">{kpis.liveFloorCount}</p>
            <p className="text-[11px] text-blue-100 mt-0.5">Active audits in progress</p>
          </div>

          <div className="rounded-2xl bg-amber-600 text-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-100">
              Moves Left
            </p>
            <p className="text-2xl font-extrabold tabular-nums mt-0.5">{kpis.pendingMovesCount}</p>
            <p className="text-[11px] text-amber-100 mt-0.5">Wrong-bin boxes queued</p>
          </div>

          <div className="rounded-2xl bg-red-600 text-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-red-100">
              Help &amp; Overdue
            </p>
            <p className="text-2xl font-extrabold tabular-nums mt-0.5">
              {kpis.openHelpCount + kpis.overdueCount}
            </p>
            <p className="text-[11px] text-red-100 mt-0.5">
              {kpis.openHelpCount} help · {kpis.overdueCount} overdue
            </p>
          </div>
        </div>
      )}

      {/* Middle 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {isAdmin ? (
          <>
            {/* Admin Left: Site Coverage Cards */}
            <Card className="border-slate-200 rounded-2xl shadow-none bg-white">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900">Site Coverage</h2>
                  <span className="text-xs text-slate-500">30-day bin verification</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {siteCoverage.map((site) => {
                    const pct =
                      site.totalBins > 0
                        ? Math.round((site.verifiedBins30d / site.totalBins) * 100)
                        : 0;
                    const tone =
                      pct === 100
                        ? "border-emerald-200 bg-emerald-50/60"
                        : site.latestStatus === "IN_PROGRESS"
                          ? "border-blue-200 bg-blue-50/60"
                          : "border-amber-200 bg-amber-50/50";
                    return (
                      <div
                        key={site.warehouseId}
                        className={`rounded-xl border p-3 space-y-1 ${tone}`}
                      >
                        <p className="text-sm font-extrabold text-slate-900">
                          {site.warehouseName}
                        </p>
                        <p className="text-xs font-semibold text-slate-700 tabular-nums">
                          {site.verifiedBins30d}/{site.totalBins} Bins ({pct}%)
                          {site.varianceInr !== null && (
                            <>
                              {" · "}
                              <span
                                className={
                                  site.varianceInr < 0
                                    ? "text-red-700 font-bold"
                                    : "text-emerald-700 font-bold"
                                }
                              >
                                {formatINR(site.varianceInr)}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Admin Right: Needs Final Stock Apply + Top Shrinkage SKUs */}
            <Card className="border-slate-200 rounded-2xl shadow-none bg-white">
              <CardContent className="p-4 space-y-3">
                <h2 className="text-sm font-extrabold text-slate-900">
                  Needs Final Stock Apply &amp; High-Value Variance
                </h2>

                {awaitingReview.length === 0 && topVariances.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No unapproved variances awaiting stock write-off.
                  </p>
                ) : (
                  <>
                    {awaitingReview.slice(0, 3).map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-extrabold text-slate-900">
                              {a.countNo ?? a.title} · {a.warehouseName}
                            </p>
                            <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                              By {a.auditorName}
                              {a.isManagerEscalated ? " (Manager Escalated)" : ""} ·{" "}
                              {a.savedBins}/{a.totalBins} Bins
                              {a.missingUnits > 0 ? ` · -${a.missingUnits} Missing` : ""}
                              {a.netVarianceInr !== null ? ` (${formatINR(a.netVarianceInr)})` : ""}
                            </p>
                          </div>
                          {a.queuedMovesCount > 0 && (
                            <Badge variant="warning">{a.queuedMovesCount} Moves Open</Badge>
                          )}
                        </div>
                        <Link
                          href={`/stock-audit/${a.id}/review`}
                          className="w-full min-h-[42px] rounded-xl bg-[#11633e] hover:bg-[#0d4f31] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                          <span>Review &amp; Apply Stock →</span>
                        </Link>
                      </div>
                    ))}

                    {topVariances.length > 0 && (
                      <div className="pt-1 divide-y divide-slate-100">
                        {topVariances.slice(0, 3).map((v) => (
                          <div
                            key={v.productId}
                            className="py-1.5 flex items-center justify-between text-xs"
                          >
                            <span className="font-medium text-slate-800 truncate pr-2">
                              {v.name}
                            </span>
                            <span
                              className={`font-bold tabular-nums shrink-0 ${
                                v.netUnits < 0 ? "text-red-700" : "text-blue-700"
                              }`}
                            >
                              {v.netUnits > 0 ? `+${v.netUnits}` : v.netUnits} u
                              {v.netInr !== null ? ` / ${formatINR(v.netInr)}` : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            {/* Manager Left: Operator Help Alert + Awaiting My Sign-Off */}
            <div className="space-y-3">
              {openHelpRequests.length > 0 && (
                <Card className="border-red-200 rounded-2xl shadow-none bg-white">
                  <CardContent className="p-4 space-y-2.5">
                    <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Headphones className="h-4 w-4 text-red-600" aria-hidden="true" />
                      <span>Operator Help Alerts ({openHelpRequests.length})</span>
                    </h2>
                    {openHelpRequests.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-xl border border-red-100 bg-red-50/50 p-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">
                            {h.requesterName} · {h.recordRef ?? "Audit"}
                          </p>
                          <p className="text-[11px] text-slate-600 truncate">{h.reason}</p>
                        </div>
                        <Link
                          href={`/stock-audit/${h.recordId}`}
                          className="shrink-0 min-h-[36px] px-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-800 inline-flex items-center"
                        >
                          Resolve
                        </Link>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card className="border-slate-200 rounded-2xl shadow-none bg-white">
                <CardContent className="p-4 space-y-2.5">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Awaiting My Sign-Off ({awaitingReview.length})
                  </h2>
                  {awaitingReview.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3">
                      No completed audits waiting for your review right now.
                    </p>
                  ) : (
                    awaitingReview.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-slate-200 p-3 space-y-2"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-slate-900">
                            {a.countNo ?? a.title} · {a.warehouseName}
                          </p>
                          <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                            {a.savedBins}/{a.totalBins} Bins by {a.auditorName}
                            {a.missingUnits > 0 ? ` · ${a.missingUnits} Missing` : ""}
                            {a.wrongBinCount > 0 ? `, ${a.wrongBinCount} Wrong-Bin` : ""}
                          </p>
                        </div>
                        <Link
                          href={`/stock-audit/${a.id}/review`}
                          className="w-full min-h-[42px] rounded-xl bg-[#11633e] hover:bg-[#0d4f31] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <span>Review Variances</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Manager Right: Live Warehouse Bin Map */}
            <Card className="border-slate-200 rounded-2xl shadow-none bg-white">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Live Bin Map{liveBinMap ? ` (${liveBinMap.warehouseName})` : ""}
                  </h2>
                  {liveBinMap?.auditRef && (
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      {liveBinMap.auditRef}
                    </span>
                  )}
                </div>

                {!liveBinMap || liveBinMap.bins.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No active bins configured in this warehouse yet.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {liveBinMap.bins.map((b) => {
                        const cls =
                          b.state === "SAVED"
                            ? "bg-emerald-600 text-white"
                            : b.state === "SCANNING"
                              ? "bg-[#185ad8] text-white ring-2 ring-blue-300"
                              : b.state === "MISPLACED"
                                ? "bg-amber-500 text-slate-950"
                                : "bg-slate-200 text-slate-700";
                        return (
                          <div
                            key={b.id}
                            className={`min-h-[40px] rounded-lg px-2 py-1.5 text-center font-mono text-xs font-bold flex items-center justify-center ${cls}`}
                          >
                            {b.code}
                            {b.state === "SAVED" ? " ✓" : ""}
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-500 flex flex-wrap gap-x-3 gap-y-1 pt-1">
                      <span className="text-emerald-700 font-semibold">● Green = Saved ✓</span>
                      <span className="text-[#185ad8] font-semibold">● Blue = Scanning</span>
                      <span className="text-amber-700 font-semibold">● Amber = Misplaced</span>
                      <span>● Slate = Pending</span>
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Live Floor In-Progress & Recent Audits List */}
      <Card className="border-slate-200 rounded-2xl shadow-none bg-white">
        <CardContent className="p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900">
              {isAdmin ? "All-Network Audits" : "Warehouse Audits"}
            </h2>
            <button
              type="button"
              onClick={() => void loadDashboard(warehouseFilter)}
              className="text-xs font-semibold text-[#185ad8] inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          {allAudits.length === 0 ? (
            <div className="py-8 text-center">
              <ClipboardCheck className="h-8 w-8 text-slate-300 mx-auto mb-1.5" aria-hidden="true" />
              <p className="text-xs text-slate-500">No stock audits recorded yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {allAudits.map((a) => {
                const progress = a.isMultiBin
                  ? a.totalBins > 0
                    ? Math.round((a.savedBins / a.totalBins) * 100)
                    : 0
                  : a.totalItems > 0
                    ? Math.round((a.countedItems / a.totalItems) * 100)
                    : 0;
                const href =
                  a.status === "COMPLETED" ? `/stock-audit/${a.id}/review` : `/stock-audit/${a.id}`;
                return (
                  <Link
                    key={a.id}
                    href={href}
                    className="block rounded-xl border border-slate-200 hover:border-slate-300 p-3 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {a.countNo && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                              {a.countNo}
                            </span>
                          )}
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {a.title}
                          </span>
                          {a.isOverdue && <Badge variant="danger">Overdue</Badge>}
                          {a.queuedMisplacedCount > 0 && (
                            <Badge variant="warning">{a.queuedMisplacedCount} Moves Left</Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {a.warehouseName} · Auditor: <strong>{a.auditorName}</strong>
                          {a.netVarianceInr !== null && a.netVarianceInr !== 0 && (
                            <span
                              className={`ml-2 font-bold ${
                                a.netVarianceInr < 0 ? "text-red-700" : "text-emerald-700"
                              }`}
                            >
                              ({formatINR(a.netVarianceInr)})
                            </span>
                          )}
                        </p>
                      </div>
                      <Badge
                        variant={
                          a.status === "APPROVED" || a.status === "COMPLETED"
                            ? "success"
                            : a.status === "REJECTED"
                              ? "danger"
                              : a.status === "IN_PROGRESS"
                                ? "info"
                                : "warning"
                        }
                      >
                        {a.status === "COMPLETED"
                          ? "Ready to Review"
                          : a.status === "IN_PROGRESS"
                            ? "In Progress"
                            : a.status}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2.5 mt-2">
                      <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full ${
                            progress === 100
                              ? "bg-emerald-600"
                              : progress > 0
                                ? "bg-[#185ad8]"
                                : "bg-slate-300"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-800 tabular-nums shrink-0">
                        {a.isMultiBin
                          ? `${a.savedBins}/${a.totalBins} Bins`
                          : `${a.countedItems}/${a.totalItems}`}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bottom Collapsed Danger Zone — Strictly Tier 1 Admin Only */}
      {payload.permissions.canResetWarehouse && <WarehouseResetCard />}

      {showBinLabels && (
        <BinLabelSheet
          warehouseId={warehouseFilter || undefined}
          onClose={() => setShowBinLabels(false)}
        />
      )}
    </div>
  );
}
