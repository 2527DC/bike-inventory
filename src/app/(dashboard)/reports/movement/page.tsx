"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { SkeletonList } from "@/components/ui/skeleton";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";

interface MovementProduct {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  category: string;
  inward: number;
  outward: number;
  monthlyOutward: number;
  classification: "FAST" | "SLOW" | "DEAD";
}

interface MovementData {
  summary: {
    fast: number;
    slow: number;
    dead: number;
    totalInward: number;
    totalOutward: number;
  };
  products: MovementProduct[];
}

const CLASSIFICATION_STYLE: Record<string, "success" | "warning" | "danger"> = {
  FAST: "success",
  SLOW: "warning",
  DEAD: "danger",
};

const CLASSIFICATION_BORDER: Record<string, string> = {
  FAST: "border-l-green-600",
  SLOW: "border-l-amber-500",
  DEAD: "border-l-red-600",
};

export default function MovementPage() {
  const [data, setData] = useState<MovementData | null>(null);
  const [loading, setLoading] = useState(true);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000)
    .toISOString()
    .split("T")[0];
  const today = new Date().toISOString().split("T")[0];
  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo);
  const [dateTo, setDateTo] = useState(today);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports/movement?dateFrom=${dateFrom}&dateTo=${dateTo}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dateFrom, dateTo]);

  const filtered =
    data?.products.filter(
      (p) => filter === "ALL" || p.classification === filter
    ) || [];

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/reports"
        backLabel="Reports"
        eyebrow="Inventory Velocity"
        title="Movement Analysis"
        subtitle="Identify fast-moving, slow-moving, and dead stock across custom date windows"
      />

      <search className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="movement-from"
              className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1"
            >
              From
            </label>
            <Input
              id="movement-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="tabular-nums min-h-[44px] sm:min-h-[38px]"
            />
          </div>
          <div>
            <label
              htmlFor="movement-to"
              className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1"
            >
              To
            </label>
            <Input
              id="movement-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="tabular-nums min-h-[44px] sm:min-h-[38px]"
            />
          </div>
        </div>

        <div
          className="flex gap-2 overflow-x-auto scrollbar-hide pt-0.5"
          role="group"
          aria-label="Velocity classification filter"
        >
          {["ALL", "FAST", "SLOW", "DEAD"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`shrink-0 min-h-[44px] sm:min-h-[34px] px-3.5 rounded-full text-xs font-semibold transition-colors focus-ring ${
                filter === f
                  ? "bg-[#185ad8] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              }`}
            >
              {f === "ALL" ? "All Products" : f}
            </button>
          ))}
        </div>
      </search>

      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <KpiTile
            label="Fast Moving"
            value={data.summary.fast}
            tone="success"
            active={filter === "FAST"}
            onClick={() => setFilter(filter === "FAST" ? "ALL" : "FAST")}
          />
          <KpiTile
            label="Slow Moving"
            value={data.summary.slow}
            tone="warning"
            active={filter === "SLOW"}
            onClick={() => setFilter(filter === "SLOW" ? "ALL" : "SLOW")}
          />
          <KpiTile
            label="Dead Stock"
            value={data.summary.dead}
            tone="danger"
            active={filter === "DEAD"}
            onClick={() => setFilter(filter === "DEAD" ? "ALL" : "DEAD")}
          />
        </div>
      )}

      {loading ? (
        <SkeletonList count={6} type="card" />
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => (
            <div
              key={p.id}
              className={`rounded-lg border border-slate-200 border-l-4 bg-white p-3.5 ${
                CLASSIFICATION_BORDER[p.classification] || "border-l-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {p.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    <span className="font-mono">{p.sku}</span> · {p.category} · Stock:{" "}
                    <strong className="text-slate-800">{p.currentStock}</strong>
                  </p>
                </div>
                <Badge variant={CLASSIFICATION_STYLE[p.classification]}>
                  {p.classification}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-4 mt-2 pt-2 border-t border-slate-100 text-xs font-medium tabular-nums">
                <span className="text-blue-700">In: {p.inward}</span>
                <span className="text-amber-700">Out: {p.outward}</span>
                <span className="text-slate-600">{p.monthlyOutward}/mo</span>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="rounded-lg border border-slate-200 bg-white py-10 text-center">
              <p className="text-sm text-slate-500">No products found</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
