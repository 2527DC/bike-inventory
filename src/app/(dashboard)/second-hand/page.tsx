"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Bike,
  Archive,
  Globe,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
import { SkeletonList } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/use-debounce";
import { usePermissions } from "@/lib/use-permissions";
import { FilterSheet } from "@/components/filter-sheet";

interface GaragePubSummary {
  publicationStatus:
    | "DRAFT"
    | "PENDING_APPROVAL"
    | "PUBLISHED"
    | "UNPUBLISHED"
    | "ARCHIVED";
  isPubliclyVisible: boolean;
  eligibilityReasons: string[];
  availabilityStatus: "AVAILABLE" | "RESERVED" | "SOLD";
  category: string | null;
  brand: string | null;
  model: string | null;
  approvedDiscountPrice: number | null;
  isFlashSale: boolean;
}

interface SecondHandItem {
  id: string;
  sku: string;
  name: string;
  condition: string;
  status: string;
  costPrice?: number;
  sellingPrice?: number | null;
  size?: string | null;
  photoUrl: string;
  customerName: string;
  createdAt: string;
  isArchived: boolean;
  isVerified?: boolean;
  bin: { code: string; name: string } | null;
  garagePublication?: GaragePubSummary;
}

interface Stats {
  inStock: { count: number; totalCostValue: number };
  soldThisMonth: { count: number; revenue: number; profit: number };
  avgMargin: number;
  aging: { over7: number; over14: number; over30: number };
}

type StatusFilter = "ALL" | "IN_STOCK" | "SOLD";
type GarageFilter = "ALL" | "LIVE" | "PENDING_APPROVAL" | "DRAFT";

const CONDITION_COLORS: Record<string, string> = {
  EXCELLENT: "bg-emerald-100 text-emerald-800",
  GOOD: "bg-blue-100 text-blue-800",
  FAIR: "bg-amber-100 text-amber-800",
  SCRAP: "bg-red-100 text-red-800",
};

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function SecondHandPage() {
  const { canView, canEdit, canApprove, canCreate } = usePermissions();
  const showMoney = canView("cost_price");
  const canAdd = canCreate("second_hand");
  const isAdmin = canEdit("second_hand");

  const [cycles, setCycles] = useState<SecondHandItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [garageFilter, setGarageFilter] = useState<GarageFilter>("ALL");
  const [conditionFilter, setConditionFilter] = useState("ALL");
  const [sizeFilter, setSizeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const debouncedSearch = useDebounce(search);
  const [actionError, setActionError] = useState("");

  const fetchData = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100" });
    if (filter !== "ALL") params.set("status", filter);
    if (conditionFilter !== "ALL") params.set("condition", conditionFilter);
    if (sizeFilter !== "ALL") params.set("size", sizeFilter);
    if (debouncedSearch.length >= 2) params.set("search", debouncedSearch);
    if (showArchived) params.set("showArchived", "true");

    Promise.all([
      fetch(`/api/second-hand?${params}`).then((r) => r.json()),
      fetch("/api/second-hand/stats").then((r) => r.json()),
    ])
      .then(([listRes, statsRes]) => {
        if (listRes.success) setCycles(listRes.data);
        if (statsRes.success) setStats(statsRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter, conditionFilter, sizeFilter, debouncedSearch, showArchived]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleArchive = async (cycleId: string, cycleName: string) => {
    if (
      !confirm(`Archive "${cycleName}"? It will be hidden from the default list.`)
    )
      return;
    try {
      await fetch(`/api/second-hand/${cycleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isArchived: true }),
      });
      fetchData();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Archive failed");
    }
  };

  const liveCount = cycles.filter(
    (c) => c.garagePublication?.isPubliclyVisible
  ).length;
  const pendingApprovalCount = cycles.filter(
    (c) =>
      c.garagePublication?.publicationStatus === "PENDING_APPROVAL" ||
      (c.garagePublication?.eligibilityReasons || []).some((r) =>
        r.startsWith("APPROVAL_INVALIDATED_")
      )
  ).length;

  const displayedCycles = cycles.filter((c) => {
    if (garageFilter === "ALL") return true;
    const pub = c.garagePublication;
    if (garageFilter === "LIVE") return Boolean(pub?.isPubliclyVisible);
    if (garageFilter === "PENDING_APPROVAL") {
      return (
        pub?.publicationStatus === "PENDING_APPROVAL" ||
        (pub?.eligibilityReasons || []).some((r) =>
          r.startsWith("APPROVAL_INVALIDATED_")
        )
      );
    }
    if (garageFilter === "DRAFT") {
      return (
        !pub ||
        pub.publicationStatus === "DRAFT" ||
        pub.publicationStatus === "UNPUBLISHED"
      );
    }
    return true;
  });

  return (
    <div className="space-y-4 pb-10">
      <WorkbenchHeader
        eyebrow="Showroom Exchange"
        title="Second-Hand Cycles & Digital Garage"
        subtitle="Manage showroom exchange inventory, owner pricing approvals, and live Digital Garage listings"
        actions={
          <>
            <a
              href={`${
                typeof window !== "undefined" && window.location.hostname === "localhost"
                  ? "http://localhost:5175"
                  : "https://bharathcyclehub.store"
              }/garage/browse?sir=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-900 transition-colors focus-ring"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Digital Garage</span>
            </a>
            {canApprove("second_hand") && (
              <Link href="/second-hand/verify">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="min-h-[44px] sm:min-h-[36px] text-amber-800 border-amber-300 hover:bg-amber-50"
                >
                  <ShieldCheck className="h-4 w-4 mr-1" aria-hidden="true" />
                  Verify Queue
                </Button>
              </Link>
            )}
            {canAdd && (
              <Link href="/second-hand/new">
                <Button type="button" size="sm" className="min-h-[44px] sm:min-h-[36px]">
                  <Plus className="h-4 w-4 mr-1" aria-hidden="true" /> Add Cycle
                </Button>
              </Link>
            )}
          </>
        }
      />

      {actionError && (
        <div className="bg-red-50 border border-red-200 border-l-4 border-l-red-600 rounded-lg p-3 text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError("")}
            className="min-h-[36px] px-2 underline font-semibold focus-ring"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <KpiTile
          label="Physical In Stock"
          value={stats ? stats.inStock.count : "—"}
          hint={showMoney && stats ? `Cost: ${formatINR(stats.inStock.totalCostValue)}` : "Showroom floor"}
          active={filter === "IN_STOCK" && garageFilter === "ALL"}
          onClick={() => {
            setFilter(filter === "IN_STOCK" ? "ALL" : "IN_STOCK");
            setGarageFilter("ALL");
          }}
        />

        <KpiTile
          label="Published Live"
          value={liveCount}
          tone="success"
          hint="Visible on Digital Garage"
          icon={<Globe className="h-4 w-4" />}
          active={garageFilter === "LIVE"}
          onClick={() => setGarageFilter(garageFilter === "LIVE" ? "ALL" : "LIVE")}
        />

        <KpiTile
          label="Awaiting Approval"
          value={pendingApprovalCount}
          tone={pendingApprovalCount > 0 ? "warning" : "neutral"}
          hint="Needs Owner Sign-Off"
          icon={<AlertTriangle className="h-4 w-4" />}
          active={garageFilter === "PENDING_APPROVAL"}
          onClick={() =>
            setGarageFilter(
              garageFilter === "PENDING_APPROVAL" ? "ALL" : "PENDING_APPROVAL"
            )
          }
        />

        {isAdmin && stats ? (
          <KpiTile
            label="Avg Gross Margin"
            value={formatINR(stats.avgMargin)}
            hint={`Sold This Month: ${stats.soldThisMonth.count}`}
          />
        ) : (
          <KpiTile
            label="Sold (Month)"
            value={stats ? stats.soldThisMonth.count : "—"}
            active={filter === "SOLD"}
            onClick={() => setFilter(filter === "SOLD" ? "ALL" : "SOLD")}
          />
        )}
      </div>

      {/* Filters & Search Row */}
      <search aria-label="Search and filter second-hand cycles" className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <Input
            type="search"
            placeholder="Search by SKU (e.g. SH-0021), bicycle model, or trade-in customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="pl-9 bg-white min-h-[44px] sm:min-h-[40px]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <FilterSheet
            className="min-w-0"
            groups={[
              {
                label: "Stock Status",
                value: filter,
                defaultValue: "ALL",
                options: [
                  { key: "ALL", label: "All Units" },
                  { key: "IN_STOCK", label: "In Stock" },
                  { key: "SOLD", label: "Sold" },
                ],
                onChange: (key) => setFilter(key as StatusFilter),
              },
              {
                label: "Size",
                value: sizeFilter,
                defaultValue: "ALL",
                options: [
                  "ALL",
                  '12"',
                  '16"',
                  '20"',
                  '24"',
                  '26"',
                  '27.5"',
                  '29"',
                  "700C",
                ].map((s) => ({
                  key: s,
                  label: s === "ALL" ? "All" : s,
                })),
                onChange: (key) => setSizeFilter(key),
              },
              {
                label: "Condition",
                value: conditionFilter,
                defaultValue: "ALL",
                options: ["ALL", "EXCELLENT", "GOOD", "FAIR", "SCRAP"].map(
                  (c) => ({
                    key: c,
                    label:
                      c === "ALL"
                        ? "All"
                        : c.charAt(0) + c.slice(1).toLowerCase(),
                  })
                ),
                onChange: (key) => setConditionFilter(key),
              },
            ]}
          />

          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowArchived(!showArchived)}
              className={`shrink-0 min-h-[44px] sm:min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors focus-ring ${
                showArchived
                  ? "bg-amber-50 text-amber-800 border border-amber-300"
                  : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Archive className="h-3.5 w-3.5 inline mr-1" aria-hidden="true" />
              {showArchived ? "Showing Archived" : "Show Archived"}
            </button>
          )}
        </div>
      </search>

      {/* Responsive Bicycle Grid */}
      {loading ? (
        <SkeletonList count={6} type="card" />
      ) : displayedCycles.length === 0 ? (
        <Card>
          <CardContent className="text-center py-14">
            <Bike className="h-10 w-10 text-slate-300 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-600">
              No second-hand bicycles match the current filter
            </p>
            {garageFilter !== "ALL" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setGarageFilter("ALL")}
                className="mt-3 min-h-[40px]"
              >
                Show All Units
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {displayedCycles.map((c) => {
            const pub = c.garagePublication;
            const isLive = Boolean(pub?.isPubliclyVisible);
            const pubStatus = pub?.publicationStatus || "DRAFT";
            const hasInvalidated = (pub?.eligibilityReasons || []).some((r) =>
              r.startsWith("APPROVAL_INVALIDATED_")
            );
            const discountPrice = pub?.approvedDiscountPrice;
            const effectivePrice =
              discountPrice && c.sellingPrice && discountPrice < c.sellingPrice
                ? discountPrice
                : c.sellingPrice;

            const accent = c.isArchived
              ? "border-l-slate-300"
              : isLive
                ? "border-l-green-600"
                : pubStatus === "PENDING_APPROVAL" || hasInvalidated
                  ? "border-l-amber-500"
                  : "border-l-slate-400";

            return (
              <div key={c.id} className="relative group">
                <Link
                  href={`/second-hand/${c.id}`}
                  className={`block rounded-lg border border-slate-200 border-l-4 ${accent} bg-white hover:border-slate-400 transition-colors p-3.5 focus-ring ${
                    c.isArchived ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex gap-3.5">
                    {/* Contained 4:3 Thumbnail */}
                    <div className="w-24 h-20 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 relative">
                      {c.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={c.photoUrl}
                          alt={c.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Bike className="h-6 w-6 text-slate-300" aria-hidden="true" />
                        </div>
                      )}
                      <span className="absolute bottom-1 left-1 bg-slate-900/90 text-white font-mono text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums">
                        {c.sku}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 break-words">
                            {c.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            Source: {c.customerName}
                            {c.bin ? ` · Bin ${c.bin.code}` : ""}
                          </p>
                        </div>

                        <Badge
                          variant={
                            c.status === "IN_STOCK" ? "success" : "default"
                          }
                          className="shrink-0"
                        >
                          {c.status === "IN_STOCK"
                            ? "In Stock"
                            : c.status === "RESERVED"
                              ? "Reserved"
                              : "Sold"}
                        </Badge>
                      </div>

                      {/* Badges Row */}
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                            CONDITION_COLORS[c.condition] || ""
                          }`}
                        >
                          {c.condition}
                        </span>

                        {c.size && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-slate-100 text-slate-700 tabular-nums">
                            {c.size}
                          </span>
                        )}

                        {isLive ? (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-green-50 border border-green-200 text-green-700 inline-flex items-center gap-1">
                            <Globe className="h-3 w-3" aria-hidden="true" /> Live on Website
                          </span>
                        ) : hasInvalidated ? (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-amber-50 border border-amber-200 text-amber-800 inline-flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Re-Approve
                          </span>
                        ) : pubStatus === "PENDING_APPROVAL" ? (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-amber-50 border border-amber-200 text-amber-800">
                            Pending Approval
                          </span>
                        ) : (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-600">
                            {pubStatus}
                          </span>
                        )}

                        {pub?.isFlashSale && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-amber-50 border border-amber-200 text-amber-800 inline-flex items-center gap-0.5">
                            <Sparkles className="h-3 w-3" aria-hidden="true" /> Flash Deal
                          </span>
                        )}
                      </div>

                      {/* Price & Margin Footer */}
                      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-xs">
                        <div className="flex items-center gap-3 flex-wrap">
                          {effectivePrice ? (
                            <span className="font-bold text-slate-900 tabular-nums text-sm">
                              {formatINR(effectivePrice)}
                              {discountPrice &&
                                c.sellingPrice &&
                                discountPrice < c.sellingPrice && (
                                  <span className="ml-1.5 text-xs text-slate-400 line-through font-normal tabular-nums">
                                    {formatINR(c.sellingPrice)}
                                  </span>
                                )}
                            </span>
                          ) : (
                            <span className="text-amber-700 font-semibold">
                              Price not set
                            </span>
                          )}

                          {showMoney && c.costPrice != null && (
                            <span className="text-slate-500 tabular-nums">
                              Cost: {formatINR(c.costPrice)}
                            </span>
                          )}
                        </div>

                        <span className="text-xs font-semibold text-slate-900 group-hover:underline">
                          Manage →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>

                {isAdmin && !c.isArchived && (
                  <button
                    type="button"
                    aria-label={`Archive ${c.name}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleArchive(c.id, c.name);
                    }}
                    title="Archive cycle"
                    className="absolute bottom-2.5 right-24 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 focus-ring"
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
