"use client";

import { useState, useEffect } from "react";
import { ArrowLeft, Building2, Search, ChevronRight, IndianRupee } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
import { ExportButtons } from "@/components/export-buttons";
import { exportToExcel, exportToPDF, type ExportColumn } from "@/lib/export";
import { useDebounce } from "@/hooks/use-debounce";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { ZohoCreditsVerificationCard } from "./_components/zoho-credits-verification-card";

const log = createLogger("accounts:vendor-ledger");

interface LedgerEntry {
  id: string;
  date: string;
  type: "BILL" | "PAYMENT" | "CREDIT_NOTE" | "DEBIT_NOTE";
  description: string;
  debit: number;
  credit: number;
  reference: string;
  balance: number;
  status?: string;
}

interface VendorLedger {
  vendor: { id: string; name: string; code: string };
  openingBalance: number;
  totalBills: number;
  totalPayments: number;
  currentBalance: number;
  entries: LedgerEntry[];
  totalEntries: number;
}

interface VendorItem {
  id: string;
  name: string;
  code: string;
  openingBalance: number;
  _outstanding: number;
}

const LEDGER_COLUMNS: ExportColumn[] = [
  {
    header: "Date",
    key: "date",
    format: (v) => {
      const d = new Date(String(v));
      return isNaN(d.getTime())
        ? String(v ?? "")
        : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    },
  },
  { header: "Type", key: "type" },
  { header: "Description", key: "description" },
  { header: "Debit (Bill)", key: "debit", align: "right", format: (v) => Number(v) > 0 ? `₹${Number(v).toLocaleString("en-IN")}` : "" },
  { header: "Credit (Payment)", key: "credit", align: "right", format: (v) => Number(v) > 0 ? `₹${Number(v).toLocaleString("en-IN")}` : "" },
  { header: "Balance", key: "balance", align: "right", format: (v) => `₹${Number(v).toLocaleString("en-IN")}` },
  { header: "Reference", key: "reference" },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export default function VendorLedgerPage() {
  const [vendors, setVendors] = useState<VendorItem[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string>("");
  const [billedToFilter, setBilledToFilter] = useState<"ALL" | "HUB" | "CENTRE">("ALL");
  const [ledger, setLedger] = useState<VendorLedger | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const ledgerKey = selectedVendor ? `${selectedVendor}|${billedToFilter}|${reloadTick}` : null;
  const [loadedLedgerKey, setLoadedLedgerKey] = useState<string | null>(null);
  const ledgerLoading = ledgerKey !== null && loadedLedgerKey !== ledgerKey;
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);

  // Fetch vendor list
  useEffect(() => {
    apiTry<VendorItem[]>("/api/vendors?limit=200")
      .then(({ data, error }) => {
        if (!error && data) setVendors(data);
        else if (error) log.warn("Failed to load vendors", { error });
      })
      .finally(() => setLoading(false));
  }, []);

  // Fetch ledger when vendor or billedTo filter changes
  useEffect(() => {
    if (!selectedVendor || !ledgerKey) return;
    let cancelled = false;
    const qs = billedToFilter !== "ALL" ? `?billedTo=${billedToFilter}` : "";
    apiTry<VendorLedger>(`/api/vendors/${selectedVendor}/ledger${qs}`)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (!error && data) setLedger(data);
        else if (error) log.warn("Failed to load vendor ledger", { selectedVendor, error });
        setLoadedLedgerKey(ledgerKey);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedVendor, billedToFilter, ledgerKey]);

  const filteredVendors = vendors.filter((v) =>
    !debouncedSearch || v.name.toLowerCase().includes(debouncedSearch.toLowerCase()) || v.code.toLowerCase().includes(debouncedSearch.toLowerCase())
  );

  // Vendor selection view
  if (!selectedVendor) {
    return (
      <div className="space-y-4">
        <WorkbenchHeader
          backHref="/accounts"
          backLabel="Accounts Hub"
          eyebrow="Payables Ledger"
          title="Vendor Ledger"
          subtitle="Select a supplier to inspect running balances, Zoho credit notes, and bill settlements."
        />

        <search aria-label="Filter vendors for ledger" className="space-y-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search vendor name or code..."
              value={search}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 min-h-[44px]"
            />
          </div>

          {/* Store / Entity Filter (BCH vs BCC) */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Store entity scope">
            {(
              [
                { key: "ALL", label: "All Stores (BCH + BCC)" },
                { key: "HUB", label: "BCH (Hub)" },
                { key: "CENTRE", label: "BCC (Centre)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={billedToFilter === opt.key}
                onClick={() => setBilledToFilter(opt.key)}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold border transition-colors ${
                  billedToFilter === opt.key
                    ? "bg-[#185ad8] text-white border-[#185ad8]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </search>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-6 w-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredVendors.map((v) => (
              <button key={v.id} type="button" onClick={() => setSelectedVendor(v.id)} className="w-full text-left focus-ring rounded-lg">
                <Card className="hover:border-slate-300 transition-colors">
                  <CardContent className="p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-8 w-8 rounded-md bg-slate-100 text-slate-600 inline-flex items-center justify-center shrink-0">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{v.name}</p>
                        <p className="text-xs font-mono text-slate-500 tabular-nums">{v.code}</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </CardContent>
                </Card>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Ledger view
  return (
    <div className="space-y-4">
      <WorkbenchHeader
        eyebrow={ledger?.vendor.code || "Vendor Ledger"}
        title={ledger?.vendor.name || "Ledger"}
        subtitle="FY 2026–27 statement of bills, payments, and credit notes"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => { setSelectedVendor(""); setLedger(null); }}
              className="min-h-[40px] gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Vendors</span>
            </Button>
            {ledger && (
              <ExportButtons
                onExcel={() => {
                  const exportRows = [
                    { date: "2026-04-01", type: "OPENING", description: "Opening Balance (FY 2026-27)", debit: ledger.openingBalance, credit: 0, balance: ledger.openingBalance, reference: "FY 2026-27" },
                    ...ledger.entries,
                    { date: new Date().toISOString(), type: "CLOSING", description: "Closing Balance & Totals", debit: ledger.totalBills, credit: ledger.totalPayments, balance: ledger.currentBalance, reference: "Net Due" },
                  ] as unknown as Record<string, unknown>[];
                  exportToExcel(
                    exportRows,
                    LEDGER_COLUMNS,
                    `ledger-${ledger.vendor.code}${billedToFilter === "HUB" ? "-bch" : billedToFilter === "CENTRE" ? "-bcc" : ""}`
                  );
                }}
                onPDF={() => {
                  const scopeLabel =
                    billedToFilter === "HUB"
                      ? "BCH (Hub)"
                      : billedToFilter === "CENTRE"
                      ? "BCC (Centre)"
                      : "All Stores (BCH + BCC)";
                  const exportRows = [
                    { date: "2026-04-01", type: "OPENING", description: "Opening Balance (FY 2026-27)", debit: ledger.openingBalance, credit: 0, balance: ledger.openingBalance, reference: "FY 2026-27" },
                    ...ledger.entries,
                    { date: new Date().toISOString(), type: "CLOSING", description: "Closing Balance & Totals", debit: ledger.totalBills, credit: ledger.totalPayments, balance: ledger.currentBalance, reference: "Net Due" },
                  ] as unknown as Record<string, unknown>[];
                  exportToPDF(
                    `Vendor Ledger Statement — ${ledger.vendor.name}`,
                    exportRows,
                    LEDGER_COLUMNS,
                    `ledger-${ledger.vendor.code}${billedToFilter === "HUB" ? "-bch" : billedToFilter === "CENTRE" ? "-bcc" : ""}`,
                    {
                      subtitle: `Vendor Code: ${ledger.vendor.code}   |   Store Scope: ${scopeLabel}   |   Financial Year: FY 2026-27`,
                      summaryCards: [
                        { label: "Opening Balance (Apr 1)", value: formatCurrency(ledger.openingBalance) },
                        { label: "Total Bills (+Debit)", value: formatCurrency(ledger.totalBills), tone: "danger" },
                        { label: "Total Paid (-Credit)", value: formatCurrency(ledger.totalPayments), tone: "success" },
                        {
                          label: "Closing Balance Due",
                          value: formatCurrency(ledger.currentBalance),
                          tone: ledger.currentBalance > 0 ? "danger" : "success",
                        },
                      ],
                    }
                  );
                }}
              />
            )}
          </>
        }
      />

      {/* Store / Entity Filter inside Vendor Ledger */}
      <search aria-label="Filter ledger by store entity" className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { key: "ALL", label: "All Stores (BCH + BCC)" },
            { key: "HUB", label: "BCH (Hub)" },
            { key: "CENTRE", label: "BCC (Centre)" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            aria-pressed={billedToFilter === opt.key}
            onClick={() => setBilledToFilter(opt.key)}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold border transition-colors ${
              billedToFilter === opt.key
                ? "bg-[#185ad8] text-white border-[#185ad8]"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </search>

      {ledgerLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-6 w-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : ledger ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <KpiTile label="Opening Bal (Apr 1)" value={formatCurrency(ledger.openingBalance)} tone="neutral" />
            <KpiTile
              label="Current Balance"
              value={formatCurrency(ledger.currentBalance)}
              tone={ledger.currentBalance > 0 ? "danger" : "success"}
            />
            <KpiTile label="Total Bills" value={formatCurrency(ledger.totalBills)} tone="warning" />
            <KpiTile label="Total Paid" value={formatCurrency(ledger.totalPayments)} tone="success" />
          </div>

          {/* Zoho Credit/Debit Notes & Brand Credit Verification (INV-064, INV-067) */}
          <ZohoCreditsVerificationCard
            vendorId={ledger.vendor.id}
            vendorName={ledger.vendor.name}
            onLedgerChanged={() => setReloadTick((t) => t + 1)}
          />

          {/* Ledger Table */}
          <div
            tabIndex={0}
            role="region"
            aria-label={`Ledger transactions for ${ledger.vendor.name}`}
            className="rounded-lg border border-slate-200 bg-white overflow-x-auto"
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-300 text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-600">
                  <th className="py-2.5 px-3 w-24">Date</th>
                  <th className="py-2.5 px-3">Particulars / Reference</th>
                  <th className="py-2.5 px-3 text-right w-28">Debit / Credit</th>
                  <th className="py-2.5 px-3 text-right w-28">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-slate-50/70">
                  <td className="py-2.5 px-3 text-slate-500 tabular-nums whitespace-nowrap">01 Apr</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">Opening Balance</td>
                  <td className="py-2.5 px-3 text-right text-slate-400 tabular-nums">—</td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
                    {formatCurrency(ledger.openingBalance)}
                  </td>
                </tr>

                {ledger.entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      entry.type === "PAYMENT" || entry.type === "CREDIT_NOTE" ? "bg-green-50/25" : ""
                    }`}
                  >
                    <td className="py-2.5 px-3 text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(entry.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                    </td>
                    <td className="py-2.5 px-3 min-w-[160px]">
                      <p className="font-medium text-slate-900 truncate max-w-xs">{entry.description}</p>
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums">{entry.reference}</p>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      {entry.debit > 0 ? (
                        <span className="text-red-700">+{formatCurrency(entry.debit)}</span>
                      ) : (
                        <span className="text-green-700">-{formatCurrency(entry.credit)}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(entry.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {ledger.entries.length === 0 && (
              <div className="text-center py-8">
                <IndianRupee className="h-6 w-6 text-slate-300 mx-auto mb-1" />
                <p className="text-xs text-slate-400">No transactions yet</p>
              </div>
            )}
          </div>

          {ledger.totalEntries > 20 && (
            <p className="text-xs text-slate-500 text-center tabular-nums">
              Showing latest 20 of {ledger.totalEntries} transactions
            </p>
          )}
        </>
      ) : null}
    </div>
  );
}
