"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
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
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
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
    <div className="space-y-4 pb-6">
      <WorkbenchHeader
        backHref="/reports"
        backLabel="Reports"
        eyebrow="Treasury & Payables"
        title="CD Discount Summary"
        badge={
          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 uppercase tracking-wider shrink-0 tabular-nums">
            {rangeDays === 365 ? "1Y" : `${rangeDays}d`}
          </span>
        }
        subtitle="Cash discount eligible, earned, and expired across vendor payment terms"
        actions={
          <Link
            href="/payments/new"
            className="min-h-[44px] sm:min-h-[36px] px-3.5 rounded-lg bg-[#11633e] hover:bg-[#0d4f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 tabular-nums focus-ring"
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pay Eligible ({fmt(totals.eligible)})</span>
          </Link>
        }
      />

      {/* Filter + Search Bar */}
      <search className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-2.5">
        <div
          className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200 shrink-0 self-start sm:self-auto"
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
              className={`min-h-[40px] sm:min-h-[32px] px-3 rounded-md text-xs font-semibold transition-colors tabular-nums focus-ring ${
                rangeDays === opt.value
                  ? "bg-[#185ad8] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-0">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Search vendor, code, or bill ref..."
            className="w-full min-h-[44px] sm:min-h-[36px] pl-9 pr-3 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
          />
        </div>
      </search>

      {/* 4-Card KPI Strip */}
      {!loading && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label="Eligible"
            value={fmt(totals.eligible)}
            tone="info"
            hint={`${counts.eligible} ${counts.eligible === 1 ? "bill" : "bills"} open`}
            badge={
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800 shrink-0 tabular-nums">
                {firstEligibleBill
                  ? `${firstEligibleBill.daysLeft}d left`
                  : "Open"}
              </span>
            }
          />
          <KpiTile
            label="Earned"
            value={fmt(totals.earned)}
            tone="success"
            hint={`${counts.earned} settled early`}
            badge={
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-100 text-green-800 shrink-0 tabular-nums">
                {captureRate}%
              </span>
            }
          />
          <KpiTile
            label="Missed"
            value={fmt(totals.missed)}
            tone="danger"
            hint={`${counts.missed} expired`}
            badge={
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-800 shrink-0">
                Expired
              </span>
            }
          />
          <article className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.04em]">
                Capture Rate
              </p>
              <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                of {fmt(totalPotential)}
              </span>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums tracking-tight leading-none">
                {captureRate}%
              </p>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden flex mt-2">
                {pctEarned > 0 && (
                  <div
                    className="h-full bg-green-600"
                    style={{ width: `${pctEarned}%` }}
                  />
                )}
                {pctEligible > 0 && (
                  <div
                    className="h-full bg-blue-600"
                    style={{ width: `${pctEligible}%` }}
                  />
                )}
                {pctMissed > 0 && (
                  <div
                    className="h-full bg-red-600"
                    style={{ width: `${pctMissed}%` }}
                  />
                )}
              </div>
            </div>
          </article>
        </section>
      )}

      {/* Vendor Performance Matrix Section */}
      {loading ? (
        <SkeletonList count={3} type="card" />
      ) : vendors.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-1.5">
          <Building2 className="h-6 w-6 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-xs font-semibold text-slate-800">
            No vendor CD records matching this view
          </p>
          <p className="text-[11px] text-slate-500">
            Configure vendor CD terms or adjust your search filter.
          </p>
        </div>
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Vendor Performance Matrix
              </h2>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 tabular-nums">
                {vendors.length}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-blue-600 inline-block" />
                Eligible
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-green-600 inline-block" />
                Earned
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-red-600 inline-block" />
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
                className="bg-white border border-slate-200 rounded-lg overflow-hidden"
              >
                {/* Vendor Header & Split Realization Bar */}
                <div className="px-3.5 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-slate-900 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                      {getInitials(v.vendorName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                          {v.vendorName}
                        </h3>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white text-slate-700 border border-slate-200 font-mono shrink-0">
                          {v.vendorCode}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 tabular-nums">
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
                      <span className="text-blue-700">
                        Elig {vEligiblePct}%
                      </span>
                      <span className="text-red-700">Miss {vMissedPct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden flex">
                      {vEarnedPct > 0 && (
                        <div
                          className="h-full bg-green-600"
                          style={{ width: `${vEarnedPct}%` }}
                        />
                      )}
                      {vEligiblePct > 0 && (
                        <div
                          className="h-full bg-blue-600"
                          style={{ width: `${vEligiblePct}%` }}
                        />
                      )}
                      {vMissedPct > 0 && (
                        <div
                          className="h-full bg-red-600"
                          style={{ width: `${vMissedPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Structured 3-Column Stat Strip */}
                <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 bg-white">
                  {/* Eligible */}
                  <div className="px-3 py-2 bg-blue-50/30 flex items-center justify-between gap-1">
                    <div>
                      <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">
                        Eligible
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-blue-700 tabular-nums leading-tight">
                        {fmt(v.withinWindow.totalDiscount)}
                      </p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-100/80 text-blue-800 tabular-nums shrink-0">
                      {v.withinWindow.count}
                    </span>
                  </div>

                  {/* Earned */}
                  <div className="px-3 py-2 bg-green-50/30 flex items-center justify-between gap-1">
                    <div>
                      <p className="text-[10px] font-bold text-green-700 uppercase tracking-wider">
                        Earned
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-green-700 tabular-nums leading-tight">
                        {fmt(v.cdUsed.totalDiscount)}
                      </p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-100/80 text-green-800 tabular-nums shrink-0">
                      {v.cdUsed.count}
                    </span>
                  </div>

                  {/* Missed */}
                  <div className="px-3 py-2 bg-red-50/30 flex items-center justify-between gap-1">
                    <div>
                      <p className="text-[10px] font-bold text-red-700 uppercase tracking-wider">
                        Missed
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-red-700 tabular-nums leading-tight">
                        {fmt(v.cdExpired.totalMissed)}
                      </p>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100/80 text-red-800 tabular-nums shrink-0">
                      {v.cdExpired.count}
                    </span>
                  </div>
                </div>

                {/* Bill Breakdown List */}
                <div className="divide-y divide-slate-100">
                  <div className="hidden sm:grid sm:grid-cols-[1.15fr_0.85fr_0.85fr_1.35fr_88px] gap-2 px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[10px] font-semibold text-slate-600 uppercase tracking-wider items-center">
                    <div>Bill &amp; Date</div>
                    <div className="text-right">Bill Amt</div>
                    <div className="text-right">CD Value</div>
                    <div className="text-center">Deadline</div>
                    <div className="text-right">Action</div>
                  </div>
                  {v.enrichedBills.map((bill) => (
                    <div
                      key={bill.id}
                      className="px-3.5 py-2.5 hover:bg-slate-50/80 transition-colors grid grid-cols-1 sm:grid-cols-[1.15fr_0.85fr_0.85fr_1.35fr_88px] gap-2 items-center text-xs"
                    >
                      {/* Col 1: Bill Number + Date */}
                      <div className="min-w-0 flex items-center justify-between sm:block">
                        <div className="inline-flex items-center gap-1 font-semibold font-mono text-slate-900 whitespace-nowrap text-xs tabular-nums">
                          <FileText
                            className={`h-3.5 w-3.5 shrink-0 ${
                              bill.cdState === "ELIGIBLE"
                                ? "text-blue-600"
                                : "text-slate-400"
                            }`}
                            aria-hidden="true"
                          />
                          <span>{bill.billNo}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                          {fmtDate(bill.billDate)}
                        </p>
                      </div>

                      {/* Col 2: Gross Bill Amount */}
                      <div className="flex sm:block items-center justify-between sm:text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap text-xs">
                        <span className="sm:hidden text-[11px] font-normal text-slate-500">
                          Bill Amount
                        </span>
                        <span>{fmt(bill.amount)}</span>
                      </div>

                      {/* Col 3: CD Terms & Value */}
                      <div className="flex sm:block items-center justify-between sm:text-right tabular-nums whitespace-nowrap">
                        <span className="sm:hidden text-[11px] text-slate-500">
                          CD ({v.cdPercentage}% Rate)
                        </span>
                        <div>
                          <span
                            className={`font-bold text-xs ${
                              bill.cdState === "ELIGIBLE"
                                ? "text-blue-700"
                                : bill.cdState === "EARNED"
                                ? "text-green-700"
                                : "text-red-700"
                            }`}
                          >
                            {fmt(bill.discount)}
                          </span>
                          <span className="hidden sm:block text-[10px] text-slate-500 leading-none mt-0.5">
                            {v.cdPercentage}% Rate
                          </span>
                        </div>
                      </div>

                      {/* Col 4: Deadline Status */}
                      <div className="flex items-center justify-between sm:justify-center min-w-0">
                        <span className="sm:hidden text-[11px] text-slate-500">
                          Deadline
                        </span>
                        {bill.cdState === "ELIGIBLE" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 tabular-nums whitespace-nowrap">
                            <Clock className="h-3 w-3 text-blue-600 shrink-0" aria-hidden="true" />
                            <span>
                              {bill.daysRemaining === 0
                                ? "Due Today"
                                : `${bill.daysRemaining}d • ${fmtShortDate(
                                    bill.cdDeadline
                                  )}`}
                            </span>
                          </span>
                        ) : bill.cdState === "EARNED" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-green-50 text-green-700 border border-green-200 tabular-nums whitespace-nowrap">
                            <CheckCircle2 className="h-3 w-3 text-green-600 shrink-0" aria-hidden="true" />
                            <span>Settled</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-red-50 text-red-700 border border-red-200 tabular-nums whitespace-nowrap">
                            <CalendarX2 className="h-3 w-3 text-red-600 shrink-0" aria-hidden="true" />
                            <span>Exp {fmtShortDate(bill.cdDeadline)}</span>
                          </span>
                        )}
                      </div>

                      {/* Col 5: Action */}
                      <div className="flex justify-end shrink-0 pt-1 sm:pt-0">
                        {bill.cdState === "ELIGIBLE" ? (
                          <Link
                            href={`/payments/new?vendorId=${v.vendorId}`}
                            className="min-h-[40px] sm:min-h-[30px] w-full sm:w-[84px] rounded-md bg-[#11633e] hover:bg-[#0d4f31] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap focus-ring"
                          >
                            <span>Pay Now</span>
                            <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </Link>
                        ) : (
                          <Link
                            href="/bills"
                            className="min-h-[40px] sm:min-h-[30px] w-full sm:w-[84px] rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium inline-flex items-center justify-center transition-colors whitespace-nowrap focus-ring"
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
        <div className="px-3.5 py-3 rounded-lg bg-white border border-slate-200 border-l-4 border-l-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
          <div className="flex items-start sm:items-center gap-2 min-w-0">
            <Lightbulb className="h-4 w-4 text-slate-900 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-slate-900">Tip:</strong> Pay{" "}
              <code className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-slate-900 font-mono font-semibold text-[11px] tabular-nums">
                {firstEligibleBill.billNo}
              </code>{" "}
              by{" "}
              <strong className="font-semibold text-slate-900 tabular-nums">
                {fmtDate(firstEligibleBill.deadline)}
              </strong>{" "}
              to save{" "}
              <strong className="font-semibold text-green-700 tabular-nums">
                {fmt(firstEligibleBill.discount)}
              </strong>
            </span>
          </div>
          <Link
            href={`/payments/new?vendorId=${firstEligibleBill.vendorId}`}
            className="min-h-[40px] sm:min-h-0 text-xs font-semibold text-slate-900 hover:underline shrink-0 inline-flex items-center gap-1 focus-ring rounded"
          >
            <span>Pay Now</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
