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
    <div className="max-w-6xl mx-auto pb-10">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Second-Hand Cycles &amp; Digital Garage Catalog
          </h1>
          <p className="text-xs text-slate-500">
            Manage showroom exchange inventory, owner pricing approvals, and live
            Digital Garage website listings
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`${
              typeof window !== "undefined" && window.location.hostname === "localhost"
                ? "http://localhost:5175"
                : "https://bharathcyclehub.store"
            }/garage/browse?sir=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Digital Garage Website
          </a>
          {canApprove("second_hand") && (
            <Link href="/second-hand/verify">
              <Button
                size="sm"
                variant="outline"
                className="text-amber-800 border-amber-300 hover:bg-amber-50 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4 mr-1" />
                Verify Queue
              </Button>
            </Link>
          )}
          {canAdd && (
            <Link href="/second-hand/new">
              <Button
                size="sm"
                className="bg-orange-600 hover:bg-orange-700 text-white cursor-pointer"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Second-Hand Cycle
              </Button>
            </Link>
          )}
        </div>
      </div>

      {actionError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 mb-3 text-xs text-red-700">
          {actionError}
          <button
            onClick={() => setActionError("")}
            className="ml-2 underline cursor-pointer"
          >
            dismiss
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
        <button
          type="button"
          onClick={() => {
            setFilter(filter === "IN_STOCK" ? "ALL" : "IN_STOCK");
            setGarageFilter("ALL");
          }}
          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
            filter === "IN_STOCK" && garageFilter === "ALL"
              ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-400"
              : "border-slate-200 bg-white hover:border-slate-300"
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Physical In Stock
          </p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
            {stats ? stats.inStock.count : "—"}
          </p>
          {showMoney && stats && (
            <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
              Cost Value: {formatINR(stats.inStock.totalCostValue)}
            </p>
          )}
        </button>

        <button
          type="button"
          onClick={() =>
            setGarageFilter(garageFilter === "LIVE" ? "ALL" : "LIVE")
          }
          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
            garageFilter === "LIVE"
              ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-500"
              : "border-emerald-200 bg-emerald-50/50 hover:border-emerald-300"
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
            <Globe className="h-3.5 w-3.5" /> Published Live
          </p>
          <p className="text-2xl font-bold text-emerald-800 tabular-nums mt-0.5">
            {liveCount}
          </p>
          <p className="text-[11px] text-emerald-700 mt-0.5">
            Visible on Digital Garage
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setGarageFilter(
              garageFilter === "PENDING_APPROVAL" ? "ALL" : "PENDING_APPROVAL"
            )
          }
          className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
            garageFilter === "PENDING_APPROVAL"
              ? "border-amber-500 bg-amber-50 ring-1 ring-amber-400"
              : "border-amber-200 bg-amber-50/50 hover:border-amber-300"
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5" /> Awaiting Approval
          </p>
          <p className="text-2xl font-bold text-amber-900 tabular-nums mt-0.5">
            {pendingApprovalCount}
          </p>
          <p className="text-[11px] text-amber-800 mt-0.5">
            Needs Owner Sign-Off
          </p>
        </button>

        {isAdmin && stats ? (
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Avg Gross Margin
              </p>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {formatINR(stats.avgMargin)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Sold This Month: {stats.soldThisMonth.count}
              </p>
            </CardContent>
          </Card>
        ) : (
          <button
            type="button"
            onClick={() => setFilter(filter === "SOLD" ? "ALL" : "SOLD")}
            className="rounded-xl border border-slate-200 bg-white p-3 text-left cursor-pointer"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Sold (Month)
            </p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
              {stats ? stats.soldThisMonth.count : "—"}
            </p>
          </button>
        )}
      </div>

      {/* Filters & Search Row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by SKU (e.g. SH-0021), bicycle model, or trade-in customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white"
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
              onClick={() => setShowArchived(!showArchived)}
              className={`shrink-0 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                showArchived
                  ? "bg-amber-100 text-amber-800 border border-amber-300"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Archive className="h-3.5 w-3.5 inline mr-1" />
              {showArchived ? "Showing Archived" : "Show Archived"}
            </button>
          )}
        </div>
      </div>

      {/* Responsive Bicycle Grid */}
      {loading ? (
        <SkeletonList count={6} type="card" />
      ) : displayedCycles.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-2xl border border-slate-200">
          <Bike className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-600">
            No second-hand bicycles match the current filter
          </p>
          {garageFilter !== "ALL" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGarageFilter("ALL")}
              className="mt-3 cursor-pointer"
            >
              Show All Units
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                ? "border-l-emerald-500"
                : pubStatus === "PENDING_APPROVAL" || hasInvalidated
                  ? "border-l-amber-500"
                  : "border-l-slate-400";

            return (
              <div key={c.id} className="relative group">
                <Link
                  href={`/second-hand/${c.id}`}
                  className={`block rounded-2xl border border-slate-200 border-l-4 ${accent} bg-white shadow-xs hover:shadow-md hover:border-slate-300 transition-all p-3.5 cursor-pointer ${
                    c.isArchived ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex gap-3.5">
                    {/* Contained 4:3 Thumbnail */}
                    <div className="w-24 h-20 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 relative">
                      {c.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={c.photoUrl}
                          alt={c.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Bike className="h-6 w-6 text-slate-300" />
                        </div>
                      )}
                      <span className="absolute bottom-1 left-1 bg-slate-900/85 text-white font-mono text-[10px] font-bold px-1.5 py-0.5 rounded">
                        {c.sku}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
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
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                            <Globe className="h-3 w-3" /> Live on Website
                          </span>
                        ) : hasInvalidated ? (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-900 inline-flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" /> Re-Approve
                          </span>
                        ) : pubStatus === "PENDING_APPROVAL" ? (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-800">
                            Pending Owner Approval
                          </span>
                        ) : (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-600">
                            {pubStatus}
                          </span>
                        )}

                        {pub?.isFlashSale && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold bg-orange-100 text-orange-800 inline-flex items-center gap-0.5">
                            <Sparkles className="h-3 w-3" /> Flash Deal
                          </span>
                        )}
                      </div>

                      {/* Price & Margin Footer */}
                      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-xs">
                        <div className="flex items-center gap-3">
                          {effectivePrice ? (
                            <span className="font-bold text-slate-900 tabular-nums text-sm">
                              {formatINR(effectivePrice)}
                              {discountPrice &&
                                c.sellingPrice &&
                                discountPrice < c.sellingPrice && (
                                  <span className="ml-1.5 text-xs text-slate-400 line-through font-normal">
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
                            <span className="text-slate-400 tabular-nums">
                              Cost: {formatINR(c.costPrice)}
                            </span>
                          )}
                        </div>

                        <span className="text-xs font-semibold text-emerald-700 group-hover:underline">
                          Manage &amp; Publish →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>

                {isAdmin && !c.isArchived && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleArchive(c.id, c.name);
                    }}
                    title="Archive cycle"
                    className="absolute bottom-3 right-36 p-1.5 rounded-lg text-slate-300 hover:text-amber-600 hover:bg-amber-50 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    <Archive className="h-3.5 w-3.5" />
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
