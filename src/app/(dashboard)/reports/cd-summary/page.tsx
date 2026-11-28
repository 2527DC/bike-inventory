"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Zap,
  Search,
  FileText,
  CalendarX2,
  CheckCircle2,
  Lightbulb,
  Clock,
  Building2,
} from "lucide-react";
import { SkeletonList } from "@/components/ui/skeleton";
import { apiTry } from "@/lib/api-client";

interface Bill {
  id: string;
  billNo: string;
  billDate: string;
  amount: number;
  paidAmount: number;
  status: string;
}

interface Vendor {
  id: string;
  name: string;
  code: string;
  cdTermsDays: number;
  cdPercentage: number;
  bills: Bill[];
}

interface EnrichedBill extends Bill {
  discount: number;
  cdState: "ELIGIBLE" | "EARNED" | "MISSED";
  cdDeadline: Date;
  daysRemaining: number;
}

interface VendorCdSummary {
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  cdTermsDays: number;
  cdPercentage: number;
  withinWindow: { count: number; totalDiscount: number; bills: string[] };
  cdUsed: { count: number; totalDiscount: number; bills: string[] };
  cdExpired: { count: number; totalMissed: number; bills: string[] };
  enrichedBills: EnrichedBill[];
}

function fmt(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function fmtDate(iso: string | Date) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function fmtShortDate(iso: string | Date) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

export default function CdSummaryPage() {
  const [rawVendors, setRawVendors] = useState<
    { vendor: Vendor; bills: Bill[] }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [rangeDays, setRangeDays] = useState<30 | 90 | 365>(90);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const { data: vendorList, error: vendorErr } = await apiTry<Vendor[]>(
        "/api/vendors?limit=200"
      );
      if (vendorErr || !vendorList) return;

      const cdVendors = vendorList.filter(
        (v) => v.cdTermsDays && v.cdPercentage
      );

      const results: { vendor: Vendor; bills: Bill[] }[] = [];
      for (const vendor of cdVendors) {
        const { data: billList, error: billErr } = await apiTry<Bill[]>(
          `/api/bills?vendorId=${vendor.id}&limit=200`
        );
        if (billErr || !billList) continue;
        results.push({ vendor, bills: billList });
      }
      setRawVendors(results);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }

  const { vendors, totals, counts, firstEligibleBill } = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - rangeDays);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const summaries: VendorCdSummary[] = [];
    let totalEarned = 0;
    let totalMissed = 0;
    let totalEligible = 0;
    let countEarned = 0;
    let countMissed = 0;
    let countEligible = 0;
    let earliestEligible: {
      billNo: string;
      vendorId: string;
      discount: number;
      deadline: Date;
      daysLeft: number;
      cdPercentage: number;
    } | null = null;

    for (const { vendor, bills: allBills } of rawVendors) {
      const bills = allBills.filter((b) => new Date(b.billDate) >= cutoff);

      const withinWindow: {
        count: number;
        totalDiscount: number;
        bills: string[];
      } = { count: 0, totalDiscount: 0, bills: [] };
      const cdUsed: {
        count: number;
        totalDiscount: number;
        bills: string[];
      } = { count: 0, totalDiscount: 0, bills: [] };
      const cdExpired: {
        count: number;
        totalMissed: number;
        bills: string[];
      } = { count: 0, totalMissed: 0, bills: [] };

      const enrichedBills: EnrichedBill[] = [];

      for (const bill of bills) {
        const billDate = new Date(bill.billDate);
        const cdDeadline = new Date(billDate);
        cdDeadline.setDate(cdDeadline.getDate() + vendor.cdTermsDays);
        cdDeadline.setHours(23, 59, 59, 999);

        const diffMs = cdDeadline.getTime() - today.getTime();
        const daysRemaining = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        const baseAmount =
          bill.status === "PAID"
            ? Number(bill.amount)
            : Math.max(0, Number(bill.amount) - Number(bill.paidAmount || 0));
        const discount = Math.round(
          (baseAmount * Number(vendor.cdPercentage)) / 100
        );

        let cdState: "ELIGIBLE" | "EARNED" | "MISSED" = "MISSED";

        if (bill.status === "PAID") {
          cdState = "EARNED";
          cdUsed.count++;
          cdUsed.totalDiscount += discount;
          cdUsed.bills.push(bill.billNo);
          totalEarned += discount;
          countEarned++;
        } else if (today <= cdDeadline) {
          cdState = "ELIGIBLE";
          withinWindow.count++;
          withinWindow.totalDiscount += discount;
          withinWindow.bills.push(bill.billNo);
          totalEligible += discount;
          countEligible++;

          if (
            !earliestEligible ||
            cdDeadline.getTime() < earliestEligible.deadline.getTime()
          ) {
            earliestEligible = {
              billNo: bill.billNo,
              vendorId: vendor.id,
              discount,
              deadline: cdDeadline,
              daysLeft: Math.max(0, daysRemaining),
              cdPercentage: vendor.cdPercentage,
            };
          }
        } else {
          cdState = "MISSED";
          cdExpired.count++;
          cdExpired.totalMissed += discount;
          cdExpired.bills.push(bill.billNo);
          totalMissed += discount;
          countMissed++;
        }

        enrichedBills.push({
          ...bill,
          discount,
          cdState,
          cdDeadline,
          daysRemaining,
        });
      }

      if (bills.length > 0) {
        summaries.push({
          vendorId: vendor.id,
          vendorName: vendor.name,
          vendorCode: vendor.code,
          cdTermsDays: vendor.cdTermsDays,
          cdPercentage: vendor.cdPercentage,
          withinWindow,
          cdUsed,
          cdExpired,
          enrichedBills,
        });
      }
    }

    summaries.sort(
      (a, b) =>
        b.withinWindow.totalDiscount - a.withinWindow.totalDiscount ||
        b.cdExpired.totalMissed - a.cdExpired.totalMissed
    );

    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? summaries.filter(
          (v) =>
            v.vendorName.toLowerCase().includes(q) ||
            v.vendorCode.toLowerCase().includes(q) ||
            v.enrichedBills.some((b) => b.billNo.toLowerCase().includes(q))
        )
      : summaries;

    return {
      vendors: filtered,
      totals: {
        earned: totalEarned,
        missed: totalMissed,
        eligible: totalEligible,
      },
      counts: {
        earned: countEarned,
        missed: countMissed,
        eligible: countEligible,
      },
      firstEligibleBill: earliestEligible,
    };
  }, [rawVendors, rangeDays, searchQuery]);

  const totalPotential = totals.earned + totals.missed + totals.eligible;
  const captureRate =
    totalPotential > 0
      ? ((totals.earned / totalPotential) * 100).toFixed(1)
      : "0.0";
  const pctEarned =
    totalPotential > 0 ? (totals.earned / totalPotential) * 100 : 0;
  const pctEligible =
    totalPotential > 0 ? (totals.eligible / totalPotential) * 100 : 0;
  const pctMissed =
    totalPotential > 0 ? (totals.missed / totalPotential) * 100 : 0;

  return (
    <div className="space-y-3 pb-6">
      {/* Ultra-Compact Header & Toolbar */}
      <div className="space-y-2 pb-2.5 border-b border-slate-200">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/reports"
              aria-label="Back to Reports"
              className="p-1.5 -ml-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-base font-bold text-slate-900 tracking-tight truncate">
              CD Discount Summary
            </h1>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase tracking-wider shrink-0">
              {rangeDays === 365 ? "1Y" : `${rangeDays}d`}
            </span>
          </div>

          <Link
            href="/payments/new"
            className="h-7 px-2.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow-2xs transition-all shrink-0"
          >
            <Zap className="h-3 w-3" />
            <span>Pay Eligible ({fmt(totals.eligible)})</span>
          </Link>
        </div>

        {/* Compact Filter + Search Row */}
        <div className="flex items-center gap-2">
          <div
            className="inline-flex p-0.5 bg-slate-100 rounded-md border border-slate-200 shrink-0"
            role="group"
            aria-label="Filter time range"
          >
            {(
              [
                { label: "30d", value: 30 },
                { label: "90d", value: 90 },
                { label: "All", value: 365 },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRangeDays(opt.value)}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-all ${
                  rangeDays === opt.value
                    ? "bg-white text-indigo-700 shadow-2xs border border-slate-200/80"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-0">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search vendor, code, or bill ref..."
              className="w-full h-7 pl-8 pr-2.5 text-[11px] bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>
        </div>
      </div>

      {/* Compact 4-Card KPI Strip */}
      {!loading && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {/* KPI 1: Eligible Now */}
          <article className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">
                Eligible
              </p>
              <span className="px-1 py-0.5 rounded text-[9px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0 tabular-nums">
                {firstEligibleBill
                  ? `${firstEligibleBill.daysLeft}d left`
                  : "Open"}
              </span>
            </div>
            <p className="text-base font-bold text-indigo-700 tabular-nums mt-0.5 leading-tight">
              {fmt(totals.eligible)}
            </p>
            <p className="text-[10px] text-slate-500 truncate tabular-nums">
              {counts.eligible} {counts.eligible === 1 ? "bill" : "bills"} open
            </p>
          </article>

          {/* KPI 2: Earned CD */}
          <article className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">
                Earned
              </p>
              <span className="px-1 py-0.5 rounded text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 tabular-nums">
                {captureRate}%
              </span>
            </div>
            <p className="text-base font-bold text-emerald-700 tabular-nums mt-0.5 leading-tight">
              {fmt(totals.earned)}
            </p>
            <p className="text-[10px] text-slate-500 truncate tabular-nums">
              {counts.earned} settled early
            </p>
          </article>

          {/* KPI 3: Missed CD */}
          <article className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">
                Missed
              </p>
              <span className="px-1 py-0.5 rounded text-[9px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                Expired
              </span>
            </div>
            <p className="text-base font-bold text-rose-700 tabular-nums mt-0.5 leading-tight">
              {fmt(totals.missed)}
            </p>
            <p className="text-[10px] text-rose-600 truncate tabular-nums">
              {counts.missed} expired
            </p>
          </article>

          {/* KPI 4: Capture Rate */}
          <article className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">
                Capture
              </p>
              <span className="text-[9px] text-slate-500 tabular-nums shrink-0">
                of {fmt(totalPotential)}
              </span>
            </div>
            <p className="text-base font-bold text-slate-900 tabular-nums mt-0.5 leading-tight">
              {captureRate}%
            </p>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden flex mt-1">
              {pctEarned > 0 && (
                <div
                  className="h-full bg-emerald-600"
                  style={{ width: `${pctEarned}%` }}
                />
              )}
              {pctEligible > 0 && (
                <div
                  className="h-full bg-indigo-600"
                  style={{ width: `${pctEligible}%` }}
                />
              )}
              {pctMissed > 0 && (
                <div
                  className="h-full bg-rose-600"
                  style={{ width: `${pctMissed}%` }}
                />
              )}
            </div>
          </article>
        </section>
      )}

      {/* Vendor Performance Matrix Section */}
      {loading ? (
        <SkeletonList count={3} type="card" />
      ) : vendors.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-1.5">
          <Building2 className="h-6 w-6 text-slate-400 mx-auto" />
          <p className="text-xs font-semibold text-slate-800">
            No vendor CD records matching this view
          </p>
          <p className="text-[11px] text-slate-500">
            Configure vendor CD terms or adjust your search filter.
          </p>
        </div>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Vendor Performance Matrix
              </h2>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
                {vendors.length}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-[10px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-indigo-600 inline-block" />
                Eligible
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-emerald-600 inline-block" />
                Earned
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-rose-600 inline-block" />
                Missed
              </span>
            </div>
          </div>

          {vendors.map((v) => {
            const vTotal =
              v.withinWindow.totalDiscount +
              v.cdUsed.totalDiscount +
              v.cdExpired.totalMissed;
            const vEligiblePct =
              vTotal > 0
                ? Math.round((v.withinWindow.totalDiscount / vTotal) * 100)
                : 0;
            const vEarnedPct =
              vTotal > 0
                ? Math.round((v.cdUsed.totalDiscount / vTotal) * 100)
                : 0;
            const vMissedPct =
              vTotal > 0 ? Math.max(0, 100 - vEligiblePct - vEarnedPct) : 0;

            return (
              <article
                key={v.vendorCode}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs"
              >
                {/* Vendor Header & Split Realization Bar (Compact) */}
                <div className="px-3.5 py-2.5 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-indigo-50 border border-indigo-200/80 text-indigo-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                      {getInitials(v.vendorName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-xs font-bold text-slate-900 truncate">
                          {v.vendorName}
                        </h3>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-white text-slate-700 border border-slate-200 font-mono shrink-0">
                          {v.vendorCode}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 tabular-nums">
                        CD Terms:{" "}
                        <strong className="font-semibold text-slate-800">
                          {v.cdPercentage}% in {v.cdTermsDays}d
                        </strong>{" "}
                        • {v.enrichedBills.length}{" "}
                        {v.enrichedBills.length === 1 ? "bill" : "bills"}
                      </p>
                    </div>
                  </div>

                  {/* Proportional Breakdown Bar */}
                  <div className="sm:w-48 space-y-1 shrink-0">
                    <div className="flex justify-between text-[10px] font-semibold tabular-nums">
                      <span className="text-indigo-700">
                        Elig {vEligiblePct}%
                      </span>
                      <span className="text-rose-700">Miss {vMissedPct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden flex">
                      {vEarnedPct > 0 && (
                        <div
                          className="h-full bg-emerald-600"
                          style={{ width: `${vEarnedPct}%` }}
                        />
                      )}
                      {vEligiblePct > 0 && (
                        <div
                          className="h-full bg-indigo-600"
                          style={{ width: `${vEligiblePct}%` }}
                        />
                      )}
                      {vMissedPct > 0 && (
                        <div
                          className="h-full bg-rose-600"
                          style={{ width: `${vMissedPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Structured 3-Column Stat Strip (Compact) */}
                <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 bg-white">
                  {/* Eligible */}
                  <div className="px-3 py-1.5 bg-indigo-50/35 flex items-center justify-between gap-1">
                    <div>
                      <p className="text-[9px] font-bold text-indigo-700 uppercase tracking-wider">
                        Eligible
                      </p>
                      <p className="text-sm font-bold text-indigo-700 tabular-nums leading-tight">
                        {fmt(v.withinWindow.totalDiscount)}
                      </p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-indigo-100/80 text-indigo-800 tabular-nums shrink-0">
                      {v.withinWindow.count}
                    </span>
                  </div>

                  {/* Earned */}
                  <div className="px-3 py-1.5 bg-emerald-50/30 flex items-center justify-between gap-1">
                    <div>
                      <p className="text-[9px] font-bold text-emerald-700 uppercase tracking-wider">
                        Earned
                      </p>
                      <p className="text-sm font-bold text-emerald-700 tabular-nums leading-tight">
                        {fmt(v.cdUsed.totalDiscount)}
                      </p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-emerald-100/80 text-emerald-800 tabular-nums shrink-0">
                      {v.cdUsed.count}
                    </span>
                  </div>

                  {/* Missed */}
                  <div className="px-3 py-1.5 bg-rose-50/35 flex items-center justify-between gap-1">
                    <div>
                      <p className="text-[9px] font-bold text-rose-700 uppercase tracking-wider">
                        Missed
                      </p>
                      <p className="text-sm font-bold text-rose-700 tabular-nums leading-tight">
                        {fmt(v.cdExpired.totalMissed)}
                      </p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-rose-100/80 text-rose-800 tabular-nums shrink-0">
                      {v.cdExpired.count}
                    </span>
                  </div>
                </div>

                {/* Bill Breakdown List (No Overlap, Compact Fixed Columns) */}
                <div className="divide-y divide-slate-100">
                  <div className="hidden sm:grid sm:grid-cols-[1.15fr_0.85fr_0.85fr_1.35fr_78px] gap-2 px-3.5 py-1.5 bg-slate-50 border-b border-slate-200 text-[9px] font-semibold text-slate-500 uppercase tracking-wider items-center">
                    <div>Bill &amp; Date</div>
                    <div className="text-right">Bill Amt</div>
                    <div className="text-right">CD Value</div>
                    <div className="text-center">Deadline</div>
                    <div className="text-right">Action</div>
                  </div>
                  {v.enrichedBills.map((bill) => (
                    <div
                      key={bill.id}
                      className="px-3.5 py-2 hover:bg-slate-50/80 transition-colors grid grid-cols-1 sm:grid-cols-[1.15fr_0.85fr_0.85fr_1.35fr_78px] gap-2 items-center text-xs"
                    >
                      {/* Col 1: Bill Number + Date */}
                      <div className="min-w-0 flex items-center justify-between sm:block">
                        <div className="inline-flex items-center gap-1 font-semibold font-mono text-slate-900 whitespace-nowrap text-[11px]">
                          <FileText
                            className={`h-3 w-3 shrink-0 ${
                              bill.cdState === "ELIGIBLE"
                                ? "text-indigo-600"
                                : "text-slate-400"
                            }`}
                          />
                          <span>{bill.billNo}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 tabular-nums whitespace-nowrap">
                          {fmtDate(bill.billDate)}
                        </p>
                      </div>

                      {/* Col 2: Gross Bill Amount */}
                      <div className="sm:text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap text-[11px]">
                        {fmt(bill.amount)}
                      </div>

                      {/* Col 3: CD Terms & Value */}
                      <div className="sm:text-right tabular-nums whitespace-nowrap">
                        <span
                          className={`font-bold text-[11px] ${
                            bill.cdState === "ELIGIBLE"
                              ? "text-indigo-700"
                              : bill.cdState === "EARNED"
                              ? "text-emerald-700"
                              : "text-rose-700"
                          }`}
                        >
                          {fmt(bill.discount)}
                        </span>
                        <span className="block text-[9px] text-slate-500 leading-none">
                          {v.cdPercentage}% Rate
                        </span>
                      </div>

                      {/* Col 4: Deadline Status */}
                      <div className="flex sm:justify-center min-w-0">
                        {bill.cdState === "ELIGIBLE" ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 tabular-nums whitespace-nowrap">
                            <Clock className="h-2.5 w-2.5 text-indigo-600 shrink-0" />
                            <span>
                              {bill.daysRemaining === 0
                                ? "Due Today"
                                : `${bill.daysRemaining}d • ${fmtShortDate(
                                    bill.cdDeadline
                                  )}`}
                            </span>
                          </span>
                        ) : bill.cdState === "EARNED" ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums whitespace-nowrap">
                            <CheckCircle2 className="h-2.5 w-2.5 text-emerald-600 shrink-0" />
                            <span>Settled</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-200 tabular-nums whitespace-nowrap">
                            <CalendarX2 className="h-2.5 w-2.5 text-rose-600 shrink-0" />
                            <span>Exp {fmtShortDate(bill.cdDeadline)}</span>
                          </span>
                        )}
                      </div>

                      {/* Col 5: Action */}
                      <div className="flex justify-end shrink-0">
                        {bill.cdState === "ELIGIBLE" ? (
                          <Link
                            href={`/payments/new?vendorId=${v.vendorId}`}
                            className="h-6 w-[74px] rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold inline-flex items-center justify-center gap-1 shadow-2xs transition-all whitespace-nowrap"
                          >
                            <span>Pay Now</span>
                            <ArrowRight className="h-2.5 w-2.5 shrink-0" />
                          </Link>
                        ) : (
                          <Link
                            href="/bills"
                            className="h-6 w-[74px] rounded border border-slate-200 hover:bg-slate-100 text-slate-700 text-[10px] font-medium inline-flex items-center justify-center transition-colors whitespace-nowrap"
                          >
                            View Bill
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Strategic Treasury Recommendation Footer */}
      {!loading && firstEligibleBill && (
        <div className="px-3 py-2 rounded-lg bg-indigo-50/70 border border-indigo-200/80 flex items-center justify-between gap-2 text-[11px] text-slate-700">
          <div className="flex items-center gap-2 min-w-0">
            <Lightbulb className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
            <span className="truncate">
              <strong className="font-semibold text-slate-900">Tip:</strong> Pay{" "}
              <code className="bg-white px-1 py-0.5 rounded border border-indigo-200 text-indigo-700 font-mono font-semibold text-[10px]">
                {firstEligibleBill.billNo}
              </code>{" "}
              by{" "}
              <strong className="font-semibold text-slate-900">
                {fmtDate(firstEligibleBill.deadline)}
              </strong>{" "}
              to save{" "}
              <strong className="font-semibold text-indigo-700 tabular-nums">
                {fmt(firstEligibleBill.discount)}
              </strong>
            </span>
          </div>
          <Link
            href={`/payments/new?vendorId=${firstEligibleBill.vendorId}`}
            className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-800 hover:underline shrink-0 inline-flex items-center gap-1"
          >
            <span>Pay Now</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  );
}
