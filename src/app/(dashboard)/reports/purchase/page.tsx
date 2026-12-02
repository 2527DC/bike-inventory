"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { SkeletonList } from "@/components/ui/skeleton";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";

interface PurchaseData {
  totalOrders: number;
  totalAmount: number;
  vendors: Array<{
    name: string;
    code: string;
    orderCount: number;
    totalAmount: number;
    pendingAmount: number;
  }>;
}

function fmt(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function PurchaseReportPage() {
  const [data, setData] = useState<PurchaseData | null>(null);
  const [loading, setLoading] = useState(true);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000)
    .toISOString()
    .split("T")[0];
  const today = new Date().toISOString().split("T")[0];
  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo);
  const [dateTo, setDateTo] = useState(today);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports/purchase?dateFrom=${dateFrom}&dateTo=${dateTo}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dateFrom, dateTo]);

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/reports"
        backLabel="Reports"
        eyebrow="Procurement"
        title="Purchase Report"
        subtitle="Vendor-wise purchase volume, order count, and pending balances"
      />

      <search className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-white p-3.5">
        <div>
          <label
            htmlFor="purchase-from"
            className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1"
          >
            From
          </label>
          <Input
            id="purchase-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="tabular-nums min-h-[44px] sm:min-h-[38px]"
          />
        </div>
        <div>
          <label
            htmlFor="purchase-to"
            className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1"
          >
            To
          </label>
          <Input
            id="purchase-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="tabular-nums min-h-[44px] sm:min-h-[38px]"
          />
        </div>
      </search>

      {data && (
        <div className="grid grid-cols-2 gap-3">
          <KpiTile label="Total Orders" value={data.totalOrders} tone="neutral" />
          <KpiTile
            label="Total Amount"
            value={fmt(data.totalAmount)}
            tone="info"
          />
        </div>
      )}

      {loading ? (
        <SkeletonList count={6} type="card" />
      ) : (
        <div className="space-y-2">
          {data?.vendors.map((v, i) => (
            <div
              key={i}
              className={`rounded-lg border border-slate-200 border-l-4 bg-white p-3.5 ${
                v.pendingAmount > 0 ? "border-l-amber-500" : "border-l-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {v.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    <span className="font-mono">{v.code}</span> · {v.orderCount}{" "}
                    {v.orderCount === 1 ? "order" : "orders"}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {fmt(v.totalAmount)}
                  </p>
                  {v.pendingAmount > 0 && (
                    <p className="text-xs font-medium text-amber-700 tabular-nums mt-0.5">
                      Pending: {fmt(v.pendingAmount)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
          {data?.vendors.length === 0 && (
            <div className="rounded-lg border border-slate-200 bg-white py-10 text-center">
              <p className="text-sm text-slate-500">No purchase data</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
