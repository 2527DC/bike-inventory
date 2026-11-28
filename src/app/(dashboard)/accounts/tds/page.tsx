"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft, Plus, CheckCircle2, AlertTriangle, Landmark,
  FileCheck2, Clock, RefreshCw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SkeletonList } from "@/components/ui/skeleton";
import { ExportButtons } from "@/components/export-buttons";
import { exportToExcel, exportToPDF, type ExportColumn } from "@/lib/export";
import { apiTry } from "@/lib/api-client";
import type { TdsRegisterEntry, TdsSection } from "@/app/api/accounts/tds/route";

interface TdsResponse {
  summary: {
    totalEntries: number;
    totalDeducted: number;
    totalDeposited: number;
    unresolvedCount: number;
    unresolvedAmount: number;
    overdueCount: number;
  };
  entries: TdsRegisterEntry[];
}

function fmtINR(v: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(v);
}

const TDS_COLUMNS: ExportColumn[] = [
  { header: "Period", key: "periodMonth" },
  { header: "Deduction Date", key: "deductionDate" },
  { header: "Payee / Vendor", key: "payeeName" },
  { header: "PAN", key: "pan" },
  { header: "Section", key: "section" },
  { header: "Bill / Ref", key: "billOrExpenseRef" },
  {
    header: "Base Amt",
    key: "baseAmount",
    align: "right",
    format: (v) => `Rs. ${Number(v).toLocaleString("en-IN")}`,
  },
  {
    header: "TDS Deducted",
    key: "tdsAmount",
    align: "right",
    format: (v) => `Rs. ${Number(v).toLocaleString("en-IN")}`,
  },
  { header: "Due Date", key: "dueDate" },
  { header: "Status", key: "status" },
  {
    header: "Challan / BSR",
    key: "challanSerialNo",
    format: (v, row) =>
      v ? `Challan ${v} | BSR ${row.bsrCode || ""}` : "UNRESOLVED",
  },
];

const SECTION_PRESETS: Record<
  TdsSection,
  { rate: number; label: string; nature: string }
> = {
  "194C": {
    rate: 2,
    label: "194C — Contractor / Transport (2%)",
    nature: "Freight & Logistics / Contractor Payment",
  },
  "194I": {
    rate: 10,
    label: "194I — Store & Godown Rent (10%)",
    nature: "Showroom & Warehouse Monthly Rent",
  },
  "194J": {
    rate: 10,
    label: "194J — Professional / CA / Audit (10%)",
    nature: "Accounting, Legal & Audit Retainer",
  },
  "194Q": {
    rate: 0.1,
    label: "194Q — Purchase of Goods > ₹50L (0.1%)",
    nature: "High-Volume Brand Cycle Purchase",
  },
};

export default function TdsRegisterPage() {
  const [data, setData] = useState<TdsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [sectionFilter, setSectionFilter] = useState<string>("ALL");
  const [showAddForm, setShowAddForm] = useState(false);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // New TDS Deduction form state
  const [periodMonth, setPeriodMonth] = useState("2026-10");
  const [deductionDate, setDeductionDate] = useState("2026-10-25");
  const [payeeName, setPayeeName] = useState("Yelahanka Hub Property Landlords");
  const [pan, setPan] = useState("AABCY9182K");
  const [section, setSection] = useState<TdsSection>("194I");
  const [billRef, setBillRef] = useState("RENT-OCT-2026");
  const [baseAmount, setBaseAmount] = useState("180000");
  const [tdsRate, setTdsRate] = useState("10");

  // Link Challan form state
  const [challanNo, setChallanNo] = useState("04821");
  const [bsrCode, setBsrCode] = useState("0510321");
  const [depositDate, setDepositDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [bankRef, setBankRef] = useState("HDFC-ITNS281-88412");
  const [evidenceNote, setEvidenceNote] = useState(
    "ITNS 281 Challan Receipt verified with HDFC Current A/c debit"
  );

  const loadRegister = useCallback(() => {
    setLoading(true);
    apiTry<TdsResponse>(
      `/api/accounts/tds?status=${statusFilter}&section=${sectionFilter}`
    )
      .then(({ data: res }) => {
        if (res) setData(res);
      })
      .finally(() => setLoading(false));
  }, [statusFilter, sectionFilter]);

  useEffect(() => {
    loadRegister();
  }, [loadRegister]);

  const handleSectionChange = (nextSec: TdsSection) => {
    setSection(nextSec);
    setTdsRate(String(SECTION_PRESETS[nextSec].rate));
  };

  const computedTdsAmount = Math.round(
    ((Number(baseAmount) || 0) * (Number(tdsRate) || 0)) / 100
  );

  const handleRecordDeduction = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const { error } = await apiTry("/api/accounts/tds", {
        method: "POST",
        json: {
          action: "record_deduction",
          periodMonth,
          deductionDate,
          payeeName,
          pan,
          section,
          natureOfPayment: SECTION_PRESETS[section].nature,
          billOrExpenseRef: billRef,
          baseAmount: Number(baseAmount) || 0,
          tdsRate: Number(tdsRate) || 0,
          tdsAmount: computedTdsAmount,
        },
      });
      if (error) setErr(error);
      else {
        setMsg(
          `Recorded TDS deduction of ${fmtINR(computedTdsAmount)} under Section ${section} for ${payeeName}.`
        );
        setShowAddForm(false);
        loadRegister();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLinkChallan = async (deductionId: string) => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const { error } = await apiTry("/api/accounts/tds", {
        method: "POST",
        json: {
          action: "link_challan",
          deductionId,
          challanSerialNo: challanNo,
          bsrCode,
          depositDate,
          bankRef,
          evidenceNote,
        },
      });
      if (error) setErr(error);
      else {
        setMsg(
          `Challan ITNS 281 (Serial: ${challanNo}, BSR: ${bsrCode}) linked and verified.`
        );
        setLinkingId(null);
        loadRegister();
      }
    } finally {
      setBusy(false);
    }
  };

  const s = data?.summary;
  const entries = data?.entries ?? [];

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/accounts"
            aria-label="Back to Accounts"
            className="p-2 -ml-2 rounded-lg hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5 text-slate-600" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900 truncate">
              Monthly TDS & Challan Register (ITNS 281)
            </h1>
            <p className="text-xs text-slate-500">
              Traceable register of TDS deductions (194C / 194I / 194J / 194Q), Challan evidence & statutory 7th due-date alerts
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {entries.length > 0 && (
            <ExportButtons
              onExcel={() =>
                exportToExcel(
                  entries as unknown as Record<string, unknown>[],
                  TDS_COLUMNS,
                  "bch-tds-register"
                )
              }
              onPDF={() =>
                exportToPDF(
                  "Monthly TDS Deduction & Challan Register",
                  entries as unknown as Record<string, unknown>[],
                  TDS_COLUMNS,
                  "bch-tds-register",
                  {
                    subtitle: "Statutory Due Date: 7th of Following Month (30th April for March) | Form 26Q Compliance",
                    summaryCards: [
                      { label: "Total TDS Deducted", value: fmtINR(s?.totalDeducted ?? 0) },
                      {
                        label: "Deposited (ITNS 281)",
                        value: fmtINR(s?.totalDeposited ?? 0),
                        tone: "success",
                      },
                      {
                        label: "Unresolved / Pending",
                        value: fmtINR(s?.unresolvedAmount ?? 0),
                        tone: (s?.unresolvedAmount ?? 0) > 0 ? "danger" : "default",
                      },
                      {
                        label: "Overdue Past 7th",
                        value: `${s?.overdueCount ?? 0} item(s)`,
                        tone: (s?.overdueCount ?? 0) > 0 ? "danger" : "success",
                      },
                    ],
                  }
                )
              }
            />
          )}
          <Button
            size="sm"
            onClick={() => setShowAddForm((v) => !v)}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            {showAddForm ? "Close Form" : "Record TDS Deduction"}
          </Button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total TDS Deducted
            </p>
            <p className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
              {fmtINR(s?.totalDeducted ?? 0)}
            </p>
            <p className="text-[10px] text-slate-500">
              {s?.totalEntries ?? 0} recorded deduction(s)
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-emerald-50/70">
          <CardContent className="p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              Challan Deposited
            </p>
            <p className="text-xl font-bold text-emerald-800 tabular-nums mt-0.5">
              {fmtINR(s?.totalDeposited ?? 0)}
            </p>
            <p className="text-[10px] text-emerald-700">Linked to BSR & Challan No</p>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/70">
          <CardContent className="p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Unresolved TDS
            </p>
            <p className="text-xl font-bold text-amber-900 tabular-nums mt-0.5">
              {fmtINR(s?.unresolvedAmount ?? 0)}
            </p>
            <p className="text-[10px] text-amber-700">
              {s?.unresolvedCount ?? 0} item(s) awaiting challan
            </p>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50/70">
          <CardContent className="p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-red-700">
              Overdue Past 7th
            </p>
            <p className="text-xl font-bold text-red-800 tabular-nums mt-0.5">
              {s?.overdueCount ?? 0}
            </p>
            <p className="text-[10px] text-red-600">Statutory 7th of next month</p>
          </CardContent>
        </Card>
      </div>

      {err && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
          {err}
        </div>
      )}
      {msg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
          {msg}
        </div>
      )}

      {/* Record TDS Deduction Form */}
      {showAddForm && (
        <Card className="border-blue-200 bg-blue-50/50">
          <CardContent className="p-3 space-y-2.5">
            <p className="text-xs font-bold text-blue-950">
              Record Monthly TDS Deduction (INV-086)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="text-[11px] text-slate-600">Period (YYYY-MM)</label>
                <Input
                  type="month"
                  value={periodMonth}
                  onChange={(e) => {
                    setPeriodMonth(e.target.value);
                    setDeductionDate(`${e.target.value}-25`);
                  }}
                  className="text-xs bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-600">Deduction Date</label>
                <Input
                  type="date"
                  value={deductionDate}
                  onChange={(e) => setDeductionDate(e.target.value)}
                  className="text-xs bg-white tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] text-slate-600">Income Tax Section</label>
                <select
                  value={section}
                  onChange={(e) => handleSectionChange(e.target.value as TdsSection)}
                  className="w-full py-1.5 px-2 rounded-md border border-slate-300 bg-white text-xs font-medium"
                >
                  {(Object.keys(SECTION_PRESETS) as TdsSection[]).map((sec) => (
                    <option key={sec} value={sec}>
                      {SECTION_PRESETS[sec].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-600">Payee / Vendor Name</label>
                <Input
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                  placeholder="Payee name"
                  className="text-xs bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-600">Payee PAN</label>
                <Input
                  value={pan}
                  onChange={(e) => setPan(e.target.value.toUpperCase())}
                  placeholder="AABCY9182K"
                  className="text-xs font-mono uppercase bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-600">Bill / Expense Voucher Ref</label>
                <Input
                  value={billRef}
                  onChange={(e) => setBillRef(e.target.value)}
                  placeholder="RENT-OCT-2026"
                  className="text-xs font-mono bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-600">Base Amount Paid/Credited (₹)</label>
                <Input
                  type="number"
                  value={baseAmount}
                  onChange={(e) => setBaseAmount(e.target.value)}
                  className="text-xs tabular-nums bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-600">TDS Rate (%)</label>
                <Input
                  type="number"
                  step="0.1"
                  value={tdsRate}
                  onChange={(e) => setTdsRate(e.target.value)}
                  className="text-xs tabular-nums bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-600">Computed TDS Deduction</label>
                <div className="py-1.5 px-3 rounded-md border border-blue-200 bg-white text-sm font-bold text-blue-800 tabular-nums">
                  {fmtINR(computedTdsAmount)}
                </div>
              </div>
            </div>

            <Button
              size="sm"
              onClick={handleRecordDeduction}
              disabled={busy}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs"
            >
              Save TDS Deduction to Register
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex bg-slate-100 rounded-lg p-0.5 text-xs font-medium">
          {[
            { key: "ALL", label: "All Entries" },
            { key: "UNRESOLVED", label: "Unresolved / Pending" },
            { key: "OVERDUE", label: "Overdue Past 7th" },
            { key: "DEPOSITED", label: "Deposited (Challan Linked)" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-2.5 py-1.5 rounded-md transition-colors ${
                statusFilter === tab.key
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
        >
          <option value="ALL">All Sections (194C / 194I / 194J / 194Q)</option>
          <option value="194C">Section 194C (Contractors / Freight)</option>
          <option value="194I">Section 194I (Rent)</option>
          <option value="194J">Section 194J (Professional Fees)</option>
          <option value="194Q">Section 194Q (Purchase of Goods)</option>
        </select>
      </div>

      {/* Register List */}
      {loading ? (
        <SkeletonList count={4} type="card" />
      ) : entries.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-2">
            <Landmark className="h-8 w-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-600">
              No TDS deductions match the selected filter
            </p>
            <Button
              size="sm"
              onClick={() => setShowAddForm(true)}
              className="bg-slate-900 text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Record First TDS Deduction
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <Card
              key={entry.id}
              className={
                entry.status === "OVERDUE"
                  ? "border-red-200 bg-red-50/30"
                  : entry.status === "DEPOSITED"
                  ? "border-emerald-200 bg-emerald-50/20"
                  : "border-amber-200 bg-amber-50/20"
              }
            >
              <CardContent className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="info" className="text-[10px] font-mono">
                        Sec {entry.section} ({entry.tdsRate}%)
                      </Badge>
                      <span className="text-xs font-mono text-slate-500">
                        Period: {entry.periodMonth}
                      </span>
                      <Badge
                        variant={
                          entry.status === "DEPOSITED"
                            ? "success"
                            : entry.status === "OVERDUE"
                            ? "danger"
                            : "warning"
                        }
                        className="text-[10px]"
                      >
                        {entry.status === "DEPOSITED"
                          ? `DEPOSITED · Challan ${entry.challanSerialNo}`
                          : entry.status === "OVERDUE"
                          ? `OVERDUE (${Math.abs(entry.daysToOrPastDue)}d past ${entry.dueDate})`
                          : `UNRESOLVED · Due ${entry.dueDate}`}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-slate-900 mt-1">
                      {entry.payeeName}{" "}
                      <span className="text-xs font-mono font-normal text-slate-500">
                        (PAN: {entry.pan})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {entry.natureOfPayment} · Ref:{" "}
                      <span className="font-mono">{entry.billOrExpenseRef}</span> · Deducted on{" "}
                      {entry.deductionDate}
                    </p>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-base font-extrabold text-slate-900">
                      {fmtINR(entry.tdsAmount)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      on base {fmtINR(entry.baseAmount)}
                    </p>
                    <p className="text-[10px] font-medium text-slate-500">
                      Statutory Due: {entry.dueDate}
                    </p>
                  </div>
                </div>

                {/* Linked Challan Evidence OR Link Challan Button */}
                {entry.status === "DEPOSITED" ? (
                  <div className="rounded-lg border border-emerald-200 bg-white p-2 text-xs flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 text-emerald-900">
                      <FileCheck2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>
                        <strong>Challan ITNS 281:</strong> Serial No{" "}
                        <code className="font-mono font-bold">{entry.challanSerialNo}</code> · BSR Code{" "}
                        <code className="font-mono font-bold">{entry.bsrCode}</code> · Deposited{" "}
                        {entry.depositDate}
                        {entry.bankRef ? ` (${entry.bankRef})` : ""}
                      </span>
                    </div>
                    {entry.evidenceNote && (
                      <span className="text-[11px] text-slate-500">{entry.evidenceNote}</span>
                    )}
                  </div>
                ) : (
                  <div className="pt-1">
                    {linkingId === entry.id ? (
                      <div className="rounded-lg border border-slate-300 bg-white p-2.5 space-y-2">
                        <p className="text-xs font-semibold text-slate-800">
                          Link Challan ITNS 281 Payment Evidence
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-500">
                              Challan Serial No (5 digits)
                            </label>
                            <Input
                              value={challanNo}
                              onChange={(e) => setChallanNo(e.target.value)}
                              placeholder="04821"
                              className="text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-500">
                              BSR Code (7 digits)
                            </label>
                            <Input
                              value={bsrCode}
                              onChange={(e) => setBsrCode(e.target.value)}
                              placeholder="0510321"
                              className="text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-500">Deposit Date</label>
                            <Input
                              type="date"
                              value={depositDate}
                              onChange={(e) => setDepositDate(e.target.value)}
                              className="text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-500">Bank UTR / Ref</label>
                            <Input
                              value={bankRef}
                              onChange={(e) => setBankRef(e.target.value)}
                              placeholder="HDFC-ITNS281-88412"
                              className="text-xs font-mono"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => handleLinkChallan(entry.id)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                          >
                            Confirm Challan Deposit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setLinkingId(null)}
                            className="text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-amber-800 flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          Unresolved — Challan ITNS 281 not yet linked (Due {entry.dueDate})
                        </span>
                        <button
                          type="button"
                          onClick={() => setLinkingId(entry.id)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                        >
                          Link Challan / Payment Evidence
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
