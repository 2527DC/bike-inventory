"use client";

import { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, Package } from "lucide-react";
import { SkeletonList } from "@/components/ui/skeleton";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";

interface StockValueData {
  canSeeCost?: boolean;
  totalItems: number;
  totalProducts: number;
  totalCostValue: number | null;
  totalSellingValue: number;
  totalMrpValue: number;
  totalInTransitQty: number;
  totalInTransitValue: number | null;
  totalOutwardQty: number;
  totalOutwardValue: number | null;
  effectiveCostValue: number | null;
  effectiveQty: number;
  breakdown: Array<{
    name: string;
    count: number;
    qty: number;
    costValue: number | null;
    sellingValue: number;
    mrpValue: number;
    inTransitQty: number;
    inTransitValue: number | null;
    outwardQty: number;
    outwardValue: number | null;
  }>;
}

function fmt(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

const TABS = [
  { key: "category", label: "By Category" },
  { key: "brand", label: "By Brand" },
];

export default function StockValuePage() {
  const [data, setData] = useState<StockValueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("category");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports/stock-value?groupBy=${tab}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/reports"
        backLabel="Reports"
        eyebrow="Inventory Valuation"
        title="Stock Value"
        subtitle="Effective cost, selling, and MRP valuation across stock, inbound, and pending dispatch"
      />

      {data && (
        <div className="space-y-3">
          {data.effectiveCostValue !== null && (
            <>
              {/* Effective Stock Value Hero */}
              <div className="rounded-lg border border-slate-200 border-l-4 border-l-slate-900 bg-white p-4 sm:p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">
                  Effective Stock Value
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums tracking-tight mt-1">
                  {fmt(data.effectiveCostValue)}
                </p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {data.effectiveQty.toLocaleString("en-IN")} units (current + in-transit − outward pending)
                </p>
              </div>

              {/* Formula Breakdown & Selling / MRP */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <KpiTile
                  label="Current Stock"
                  value={fmt(data.totalCostValue ?? 0)}
                  hint={`${data.totalItems.toLocaleString("en-IN")} units`}
                  tone="info"
                  icon={<Package className="h-4 w-4" />}
                />
                <KpiTile
                  label="+ In Transit (Inbound)"
                  value={`+ ${fmt(data.totalInTransitValue ?? 0)}`}
                  hint={`${data.totalInTransitQty.toLocaleString("en-IN")} units arriving`}
                  tone="warning"
                  icon={<TrendingUp className="h-4 w-4" />}
                />
                <KpiTile
                  label="− Outward Pending"
                  value={`− ${fmt(data.totalOutwardValue ?? 0)}`}
                  hint={`${data.totalOutwardQty.toLocaleString("en-IN")} units to dispatch`}
                  tone="danger"
                  icon={<TrendingDown className="h-4 w-4" />}
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <KpiTile
              label="Selling Value"
              value={fmt(data.totalSellingValue)}
              tone="success"
            />
            <KpiTile
              label="MRP Value"
              value={fmt(data.totalMrpValue)}
              tone="neutral"
            />
          </div>
        </div>
      )}

      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Group stock value by"
        className="flex gap-1 bg-slate-100 border border-slate-200 rounded-lg p-1 overflow-x-auto"
      >
        {TABS.map((t) => {
          const isSelected = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setTab(t.key)}
              className={`flex-1 min-h-[44px] sm:min-h-[36px] text-xs font-semibold px-3 rounded-md transition-colors whitespace-nowrap focus-ring ${
                isSelected
                  ? "bg-[#185ad8] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <SkeletonList count={6} type="card" />
      ) : (
        <div className="space-y-2">
          {data?.breakdown.map((group, i) => (
            <div
              key={i}
              className="rounded-lg border border-slate-200 bg-white p-3.5"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <p className="text-sm font-semibold text-slate-900">
                  {group.name}
                </p>
                <span className="text-xs text-slate-500 tabular-nums shrink-0">
                  {group.count} products · {group.qty} units
                </span>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-medium">
                {group.costValue !== null && (
                  <span className="text-slate-800 tabular-nums">
                    Cost: <strong>{fmt(group.costValue)}</strong>
                  </span>
                )}
                <span className="text-green-700 tabular-nums">
                  Sell: <strong>{fmt(group.sellingValue)}</strong>
                </span>
              </div>
              {(group.inTransitQty > 0 || group.outwardQty > 0) && (
                <div className="flex flex-wrap gap-4 text-[11px] font-medium mt-1.5 pt-1.5 border-t border-slate-100">
                  {group.inTransitQty > 0 && (
                    <span className="text-amber-700 tabular-nums">
                      +{group.inTransitQty} incoming
                    </span>
                  )}
                  {group.outwardQty > 0 && (
                    <span className="text-red-700 tabular-nums">
                      −{group.outwardQty} outward
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
          {data?.breakdown.length === 0 && (
            <div className="rounded-lg border border-slate-200 bg-white py-10 text-center">
              <p className="text-sm text-slate-500">No stock data</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
