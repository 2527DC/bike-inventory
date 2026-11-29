"use client";

import { useState, useEffect } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CreditCard,
  Receipt,
  ArrowRightLeft,
  MessageCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SkeletonDashboard } from "@/components/ui/skeleton";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";

interface DailyData {
  date: string;
  inwards: { count: number; totalQty: number };
  outwards: { count: number; totalQty: number };
  payments: { count: number; totalAmount: number };
  expenses: { count: number; totalAmount: number };
  transfers: number;
  recentTransactions: Array<{
    id: string;
    type: string;
    quantity: number;
    createdAt: string;
    product: { name: string; sku: string };
    user: { name: string };
  }>;
}

function fmt(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function DailyReportPage() {
  const [data, setData] = useState<DailyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/reports/daily?date=${date}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [date]);

  function handleWhatsAppShare() {
    if (!data) return;
    const d = new Date(data.date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const msg = `*BCH Daily Report — ${d}*\n\nInwards: ${data.inwards.totalQty} items (${data.inwards.count} entries)\nOutwards: ${data.outwards.totalQty} items (${data.outwards.count} entries)\nPayments: ${fmt(data.payments.totalAmount)} (${data.payments.count})\nExpenses: ${fmt(data.expenses.totalAmount)} (${data.expenses.count})${data.transfers > 0 ? `\nTransfers: ${data.transfers} approved` : ""}\n\n— Sent from BCH App`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  }

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/reports"
        backLabel="Reports"
        eyebrow="Daily Operations"
        title="Daily Activity"
        subtitle="Inwards, outwards, vendor payments, approved transfers, and store expenses"
        actions={
          data ? (
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#11633e] hover:bg-[#0d4f31] text-white px-3.5 text-xs font-semibold transition-colors focus-ring"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Share to WhatsApp</span>
            </button>
          ) : undefined
        }
      />

      <search className="rounded-lg border border-slate-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center gap-2">
        <label htmlFor="daily-report-date" className="text-xs font-semibold uppercase tracking-[0.04em] text-slate-500">
          Report Date
        </label>
        <Input
          id="daily-report-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="sm:w-56 tabular-nums min-h-[44px] sm:min-h-[38px]"
        />
      </search>

      {loading ? (
        <SkeletonDashboard />
      ) : (
        data && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiTile
                label="Inwards"
                value={`${data.inwards.totalQty} units`}
                hint={`${data.inwards.count} transactions`}
                tone="info"
                icon={<ArrowDownCircle className="h-4 w-4" />}
              />
              <KpiTile
                label="Outwards"
                value={`${data.outwards.totalQty} units`}
                hint={`${data.outwards.count} transactions`}
                tone="warning"
                icon={<ArrowUpCircle className="h-4 w-4" />}
              />
              <KpiTile
                label="Payments"
                value={fmt(data.payments.totalAmount)}
                hint={`${data.payments.count} payments`}
                tone="success"
                icon={<CreditCard className="h-4 w-4" />}
              />
              <KpiTile
                label="Expenses"
                value={fmt(data.expenses.totalAmount)}
                hint={`${data.expenses.count} entries`}
                tone="danger"
                icon={<Receipt className="h-4 w-4" />}
              />
            </div>

            {data.transfers > 0 && (
              <KpiTile
                label="Approved Transfers"
                value={data.transfers}
                hint="Inter-store / warehouse stock transfers approved"
                tone="neutral"
                icon={<ArrowRightLeft className="h-4 w-4" />}
              />
            )}

            {data.recentTransactions.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">
                  Recent Stock Transactions ({data.recentTransactions.length})
                </h2>
                <div className="space-y-2">
                  {data.recentTransactions.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded-lg border border-slate-200 border-l-4 bg-white p-3.5 flex items-center justify-between gap-3 ${
                        t.type === "INWARD" ? "border-l-blue-600" : "border-l-amber-500"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {t.product.name}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          <span className="font-mono">{t.product.sku}</span> · By {t.user.name}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-base font-bold text-slate-900 tabular-nums">
                          {t.quantity}
                        </p>
                        <Badge variant={t.type === "INWARD" ? "info" : "warning"}>
                          {t.type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )
      )}
    </div>
  );
}
