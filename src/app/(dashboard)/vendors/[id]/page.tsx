"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { Phone, MessageSquare, AlertCircle, Check, Loader2, Power, BookOpen } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { SkeletonList } from "@/components/ui/skeleton";
import type { Vendor, PurchaseOrder, VendorBill, VendorCredit } from "@/types";
import { usePermissions } from "@/lib/use-permissions";
import { apiFetch } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { VendorBrands } from "./_components/vendor-brands";
import { VendorContact } from "./_components/vendor-contact";

const log = createLogger("vendors:detail");

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

type VendorDetail = Vendor & {
  purchaseOrders: PurchaseOrder[];
  bills: (VendorBill & { payments: Array<{ amount: number }> })[];
  credits: VendorCredit[];
  _count?: { issues: number };
  /** Zoho's vendor id. Written only by the Zoho bill import; read-only here, never sent on PUT. */
  zohoVendorId?: string | null;
};

export default function VendorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { canEdit: canEditCheck, canView } = usePermissions();
  const canEditBalance = canEditCheck("vendors");
  // The brand ledger (the ledger app's per-vendor screen at /ledger/[id]) has no sidebar entry
  // on purpose — this button is the only way in. Cosmetic gate; the API re-checks.
  const canOpenLedger = canView("brand_ledger");
  const [vendor, setVendor] = useState<VendorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"overview" | "pos" | "bills" | "credits" | "issues" | "ledger">("overview");
  const [ledger, setLedger] = useState<{ openingBalance: number; currentBalance: number; entries: Array<{ id: string; date: string; type: string; description: string; debit: number; credit: number; balance: number }> } | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [editingBalance, setEditingBalance] = useState(false);
  const [balanceValue, setBalanceValue] = useState("");
  const [savingBalance, setSavingBalance] = useState(false);
  const [editingTerms, setEditingTerms] = useState(false);
  const [termsValue, setTermsValue] = useState("");
  const [savingTerms, setSavingTerms] = useState(false);
  const [editingCd, setEditingCd] = useState(false);
  const [cdDaysValue, setCdDaysValue] = useState("");
  const [cdPctValue, setCdPctValue] = useState("");
  const [savingCd, setSavingCd] = useState(false);
  const [actionError, setActionError] = useState("");

  // The vendor's one contact (person, designation, phone, email, WhatsApp) is edited by
  // <VendorContact> below and saved on the Vendor row (plan 2109 R28). The VendorContact list
  // and its add / delete calls to /api/vendors/[id]/contacts were removed.

  const loadVendor = useCallback(() => {
    apiFetch<VendorDetail>(`/api/vendors/${id}`)
      .then((res) => setVendor(res))
      .catch((e) => log.warn("vendor failed to load", { vendorId: id, error: e instanceof Error ? e.message : String(e) }))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => { loadVendor(); }, [loadVendor]);

  // Load ledger when tab is selected
  useEffect(() => {
    if (tab === "ledger" && !ledger) {
      setLedgerLoading(true);
      apiFetch<NonNullable<typeof ledger>>(`/api/vendors/${id}/ledger`)
        .then((res) => setLedger(res))
        .catch((e) => log.warn("vendor ledger failed to load", { vendorId: id, error: e instanceof Error ? e.message : String(e) }))
        .finally(() => setLedgerLoading(false));
    }
  }, [tab, id, ledger]);

  // Refetch when tab becomes visible (another user may have updated)
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") loadVendor(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [loadVendor]);

  if (loading) {
    return (
      <div className="py-2">
        <SkeletonList count={5} type="card" />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-slate-400">Vendor not found</p>
        <Link href="/vendors" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
          Back to Vendors
        </Link>
      </div>
    );
  }

  const whatsappLink = vendor.whatsappNumber
    ? `https://wa.me/91${vendor.whatsappNumber.replace(/\D/g, "").slice(-10)}`
    : null;

  const totalOutstanding = vendor.bills
    .filter((b) => b.status !== "PAID")
    .reduce((sum, b) => sum + (b.amount - b.paidAmount), 0);

  const issueCount = vendor._count?.issues ?? 0;

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "pos", label: `POs (${vendor.purchaseOrders.length})` },
    { key: "bills", label: `Bills (${vendor.bills.length})` },
    { key: "credits", label: `Credits (${vendor.credits.length})` },
    { key: "issues", label: `Issues (${issueCount})` },
    { key: "ledger", label: "Ledger" },
  ] as const;

  return (
    <div className="space-y-4">
      {actionError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs text-red-700">
          {actionError}
          <button type="button" onClick={() => setActionError("")} className="ml-2 underline">dismiss</button>
        </div>
      )}

      <WorkbenchHeader
        backHref="/vendors"
        backLabel="Vendors"
        eyebrow={vendor.code}
        title={vendor.name}
        badge={
          canEditBalance ? (
            <button
              type="button"
              onClick={async () => {
                const newStatus = !vendor.isActive;
                if (!confirm(`Mark this vendor as ${newStatus ? "Active" : "Inactive"}?`)) return;
                try {
                  await apiFetch(`/api/vendors/${id}`, { method: "PUT", json: { isActive: newStatus } });
                  setVendor({ ...vendor, isActive: newStatus });
                } catch (e) {
                  log.warn("vendor status change failed", { vendorId: id, error: e instanceof Error ? e.message : String(e) });
                  setActionError(e instanceof Error ? e.message : "Could not change vendor status");
                }
              }}
              className={`inline-flex min-h-[32px] items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors ${
                vendor.isActive
                  ? "bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                  : "bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <Power className="h-3 w-3" />
              {vendor.isActive ? "Active" : "Inactive"}
            </button>
          ) : (
            <Badge variant={vendor.isActive ? "success" : "default"}>
              {vendor.isActive ? "Active" : "Inactive"}
            </Badge>
          )
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {vendor.phone && (
              <a href={`tel:${vendor.phone}`}>
                <Button variant="outline" size="sm" className="min-h-[40px]">
                  <Phone className="h-3.5 w-3.5 mr-1.5" /> Call
                </Button>
              </a>
            )}
            {whatsappLink && (
              <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm" className="min-h-[40px] text-green-700 border-green-300 hover:bg-green-50">
                  <MessageSquare className="h-3.5 w-3.5 mr-1.5" /> WhatsApp
                </Button>
              </a>
            )}
            {canOpenLedger && (
              <Link href={`/ledger/${id}`}>
                <Button variant="crimson" size="sm" className="min-h-[40px]">
                  <BookOpen className="h-3.5 w-3.5 mr-1.5" /> Brand Ledger
                </Button>
              </Link>
            )}
          </div>
        }
      />

      {/* Outstanding & Opening Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {totalOutstanding > 0 && (
          <Card className="bg-red-50/40 border-red-200">
            <CardContent className="p-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-red-700">Total Outstanding</span>
              <span className="text-xl font-bold text-red-700 tabular-nums">{formatCurrency(totalOutstanding)}</span>
            </CardContent>
          </Card>
        )}

        {canEditBalance && vendor && (
          <Card className="bg-white border-slate-200">
            <CardContent className="p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Opening Balance (Apr 1)</p>
                  {!editingBalance ? (
                    <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatCurrency(vendor.openingBalance || 0)}
                    </p>
                  ) : (
                    <input
                      type="number"
                      value={balanceValue}
                      onChange={(e) => setBalanceValue(e.target.value)}
                      className="mt-1 w-36 px-2.5 py-1.5 text-sm font-bold border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-slate-900"
                      autoFocus
                      min="0"
                      step="0.01"
                    />
                  )}
                </div>
                {!editingBalance ? (
                  <button
                    type="button"
                    onClick={() => { setBalanceValue(String(vendor.openingBalance || 0)); setEditingBalance(true); }}
                    className="min-h-[36px] px-2.5 text-xs text-slate-900 font-semibold underline"
                  >
                    Edit
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingBalance(false)}
                      className="min-h-[36px] px-2 text-xs text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setSavingBalance(true);
                        try {
                          await apiFetch(`/api/vendors/${id}`, {
                            method: "PUT",
                            json: { openingBalance: parseFloat(balanceValue) || 0 },
                          });
                          setVendor({ ...vendor, openingBalance: parseFloat(balanceValue) || 0 });
                          setEditingBalance(false);
                        } catch (e) {
                          log.warn("save opening balance failed", { vendorId: id, error: e instanceof Error ? e.message : String(e) });
                          setActionError(e instanceof Error ? e.message : "Save balance failed");
                        } finally { setSavingBalance(false); }
                      }}
                      disabled={savingBalance}
                      className="min-h-[36px] flex items-center gap-1 bg-slate-900 text-white px-3 rounded-lg text-xs font-semibold disabled:opacity-50"
                    >
                      {savingBalance ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                      Save
                    </button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Vendor sections" className="flex gap-1 overflow-x-auto scrollbar-hide bg-white border border-slate-200 rounded-lg p-1">
        {tabs.map((t) => {
          const selected = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(t.key)}
              className={`relative flex-none sm:flex-1 min-h-[40px] px-3 text-xs font-semibold rounded-md whitespace-nowrap transition-colors focus-ring ${
                selected
                  ? "bg-red-700 text-white after:content-[''] after:absolute after:inset-x-2.5 after:bottom-1 after:border-b-2 after:border-white/80"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {tab === "overview" && (
        <div className="space-y-3">
          {vendor.addressLine1 && (
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Address</p>
              <p className="text-sm text-slate-700">
                {vendor.addressLine1}{vendor.city ? `, ${vendor.city}` : ""}{vendor.state ? `, ${vendor.state}` : ""} {vendor.pincode || ""}
              </p>
            </div>
          )}
          {vendor.gstin && (
            <div>
              <p className="text-xs text-slate-500 mb-0.5">GSTIN</p>
              <p className="text-sm text-slate-700 font-mono">{vendor.gstin}</p>
            </div>
          )}
          {vendor.zohoVendorId && (
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Zoho vendor id</p>
              <p className="text-sm text-slate-700 font-mono select-all">{vendor.zohoVendorId}</p>
            </div>
          )}

          <VendorContact
            vendorId={id}
            contact={vendor}
            canEdit={canEditBalance}
            onSaved={(patch) => setVendor(vendor ? { ...vendor, ...patch } : vendor)}
          />

          <VendorBrands
            vendorId={id}
            vendorName={vendor.name}
            initial={vendor.brands ?? []}
            canEdit={canEditBalance}
            onSaved={(brands) => setVendor(vendor ? { ...vendor, brands } : vendor)}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Payment Terms</p>
              {canEditBalance && editingTerms ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={termsValue}
                    onChange={(e) => setTermsValue(e.target.value)}
                    className="w-16 px-2 py-1 text-sm font-medium border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-400"
                    autoFocus
                    min="0"
                  />
                  <span className="text-xs text-slate-500">days</span>
                  <button
                    onClick={async () => {
                      setSavingTerms(true);
                      try {
                        const val = parseInt(termsValue) || 0;
                        await apiFetch(`/api/vendors/${id}`, { method: "PUT", json: { paymentTermDays: val } });
                        setVendor({ ...vendor, paymentTermDays: val });
                        setEditingTerms(false);
                      } catch (e) {
                        log.warn("save payment terms failed", { vendorId: id, error: e instanceof Error ? e.message : String(e) });
                        setActionError(e instanceof Error ? e.message : "Save terms failed");
                      } finally { setSavingTerms(false); }
                    }}
                    disabled={savingTerms}
                    className="p-1 bg-slate-900 text-white rounded-md disabled:opacity-50"
                  >
                    {savingTerms ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                  </button>
                  <button onClick={() => setEditingTerms(false)} className="text-xs text-slate-500">Cancel</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <p className="text-sm text-slate-700 tabular-nums">{vendor.paymentTermDays} days</p>
                  {canEditBalance && (
                    <button
                      onClick={() => { setTermsValue(String(vendor.paymentTermDays)); setEditingTerms(true); }}
                      className="text-xs text-blue-600 font-medium"
                    >
                      Edit
                    </button>
                  )}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Credit Limit</p>
              <p className="text-sm text-slate-700 tabular-nums">{formatCurrency(vendor.creditLimit)}</p>
            </div>
          </div>
          <div>
            <p className="text-xs text-slate-500 mb-0.5">Cash Discount</p>
            {editingCd ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={cdPctValue}
                  onChange={(e) => setCdPctValue(e.target.value)}
                  placeholder="%"
                  className="w-16 px-2 py-1 text-sm border border-slate-300 rounded-md"
                />
                <span className="text-xs text-slate-400">% in</span>
                <input
                  type="number"
                  value={cdDaysValue}
                  onChange={(e) => setCdDaysValue(e.target.value)}
                  placeholder="days"
                  className="w-16 px-2 py-1 text-sm border border-slate-300 rounded-md"
                />
                <span className="text-xs text-slate-400">days</span>
                <button
                  onClick={async () => {
                    setSavingCd(true);
                    try {
                      await apiFetch(`/api/vendors/${id}`, {
                        method: "PUT",
                        json: {
                          cdPercentage: parseFloat(cdPctValue) || 0,
                          cdTermsDays: parseInt(cdDaysValue) || 0,
                        },
                      });
                      loadVendor(); setEditingCd(false);
                    } catch (e) {
                      log.warn("save cash discount failed", { vendorId: id, error: e instanceof Error ? e.message : String(e) });
                      setActionError(e instanceof Error ? e.message : "Save cash discount failed");
                    } finally { setSavingCd(false); }
                  }}
                  disabled={savingCd}
                  className="p-1 bg-slate-900 text-white rounded-md disabled:opacity-50"
                >
                  {savingCd ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                </button>
                <button onClick={() => setEditingCd(false)} className="text-xs text-slate-500">Cancel</button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {vendor.cdPercentage && vendor.cdTermsDays ? (
                  <p className="text-sm text-slate-700 tabular-nums">{vendor.cdPercentage}% within {vendor.cdTermsDays} days</p>
                ) : (
                  <p className="text-sm text-slate-400">Not set</p>
                )}
                {canEditBalance && (
                  <button
                    onClick={() => {
                      setCdPctValue(String(vendor.cdPercentage || ""));
                      setCdDaysValue(String(vendor.cdTermsDays || ""));
                      setEditingCd(true);
                    }}
                    className="text-xs text-blue-600 font-medium"
                  >
                    Edit
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* POs Tab */}
      {tab === "pos" && (
        <div className="space-y-2">
          {vendor.purchaseOrders.map((po) => (
            <Link key={po.id} href={`/purchase-orders/${po.id}`}>
              <Card className="hover:border-slate-300 mb-2">
                <CardContent className="p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900 tabular-nums">{po.poNumber}</p>
                    <p className="text-xs text-slate-500 tabular-nums">{new Date(po.orderDate).toLocaleDateString("en-IN")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900 tabular-nums">{formatCurrency(po.grandTotal)}</p>
                    <Badge variant={po.status === "RECEIVED" ? "success" : po.status === "CANCELLED" ? "danger" : "warning"}>
                      {po.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
          {vendor.purchaseOrders.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No purchase orders</p>}
        </div>
      )}

      {/* Bills Tab */}
      {tab === "bills" && (
        <div className="space-y-2">
          {vendor.bills.map((bill) => {
            const remaining = bill.amount - bill.paidAmount;
            // Calculate due date from billDate + vendor's payment terms (app controls overdue)
            const appDueDate = new Date(bill.billDate);
            appDueDate.setDate(appDueDate.getDate() + (vendor.paymentTermDays || 30));
            const isOverdue = appDueDate < new Date() && remaining > 0;
            return (
              <Link key={bill.id} href={`/bills/${bill.id}`}>
                <Card className={`hover:border-slate-300 mb-2 ${isOverdue ? "border-red-200" : ""}`}>
                  <CardContent className="p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-900 tabular-nums">{bill.billNo}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {new Date(bill.billDate).toLocaleDateString("en-IN")} · Due: {appDueDate.toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold tabular-nums ${remaining > 0 ? "text-red-600" : "text-green-600"}`}>
                        {formatCurrency(remaining)}
                      </p>
                      <Badge variant={bill.status === "PAID" ? "success" : isOverdue ? "danger" : "warning"}>
                        {isOverdue ? "OVERDUE" : bill.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
          {vendor.bills.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No bills</p>}
        </div>
      )}

      {/* Credits Tab */}
      {tab === "credits" && (
        <div className="space-y-2">
          {vendor.credits.map((credit) => (
            <Card key={credit.id} className="mb-2">
              <CardContent className="p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900 tabular-nums">{credit.creditNoteNo}</p>
                  <p className="text-xs text-slate-500 tabular-nums">{new Date(credit.creditDate).toLocaleDateString("en-IN")}</p>
                  {credit.reason && <p className="text-xs text-slate-400 mt-0.5">{credit.reason}</p>}
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900 tabular-nums">{formatCurrency(credit.amount)}</p>
                  <p className="text-xs text-slate-500 tabular-nums">Used: {formatCurrency(credit.usedAmount)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
          {vendor.credits.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No credit notes</p>}
        </div>
      )}

      {/* Issues Tab */}
      {tab === "issues" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-slate-500" />
              <p className="text-sm font-medium text-slate-700">
                {issueCount} issue{issueCount !== 1 ? "s" : ""} recorded
              </p>
            </div>
            <Link href={`/vendor-issues?vendorId=${vendor.id}`}>
              <Badge variant="info" className="cursor-pointer">View All</Badge>
            </Link>
          </div>
          <Link href={`/vendor-issues/new`}>
            <Card className="hover:border-slate-300 border-dashed">
              <CardContent className="p-3 text-center">
                <p className="text-sm text-blue-600 font-medium">+ Report New Issue</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      )}

      {/* Ledger Tab */}
      {tab === "ledger" && (
        <div>
          {ledgerLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            </div>
          ) : ledger ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-[11px] text-slate-500">Opening Balance</p>
                  <p className="text-sm font-medium text-slate-700 tabular-nums">{formatCurrency(ledger.openingBalance)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-slate-500">Current Balance</p>
                  <p className={`text-sm font-bold tabular-nums ${ledger.currentBalance > 0 ? "text-red-600" : "text-green-600"}`}>
                    {formatCurrency(ledger.currentBalance)}
                  </p>
                </div>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <div className="grid grid-cols-12 gap-0 bg-slate-100 px-2 py-1.5 text-[11px] font-semibold text-slate-600">
                  <div className="col-span-3">Date</div>
                  <div className="col-span-4">Description</div>
                  <div className="col-span-2 text-right">Debit</div>
                  <div className="col-span-3 text-right">Balance</div>
                </div>
                {ledger.entries.map((entry) => (
                  <div key={entry.id} className={`grid grid-cols-12 gap-0 px-2 py-2 border-t border-slate-100 text-xs ${entry.type === "PAYMENT" ? "bg-green-50/50" : ""}`}>
                    <div className="col-span-3 text-slate-500 tabular-nums">{new Date(entry.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</div>
                    <div className="col-span-4 text-slate-900 truncate">{entry.description}</div>
                    <div className="col-span-2 text-right tabular-nums">
                      {entry.type === "BILL" ? (
                        <span className="text-red-600">{formatCurrency(entry.debit)}</span>
                      ) : (
                        <span className="text-green-600">-{formatCurrency(entry.credit)}</span>
                      )}
                    </div>
                    <div className="col-span-3 text-right font-medium tabular-nums">{formatCurrency(entry.balance)}</div>
                  </div>
                ))}
                {ledger.entries.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-4">No transactions</p>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 text-center py-8">Could not load ledger</p>
          )}
        </div>
      )}
    </div>
  );
}
