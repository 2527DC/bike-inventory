"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { CreditCard, Phone, MessageSquare } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
import { SkeletonList } from "@/components/ui/skeleton";

interface InvoiceDetail {
  id: string;
  invoiceNo: string;
  customerId: string;
  amount: number;
  paidAmount: number;
  status: string;
  invoiceDate: string;
  dueDate: string;
  notes?: string;
  customer: { id: string; name: string; phone?: string; email?: string };
  payments: Array<{
    id: string;
    amount: number;
    paymentMode: string;
    paymentDate: string;
    referenceNo?: string;
    notes?: string;
    recordedBy: { name: string };
  }>;
}

const PAYMENT_MODES = ["CASH", "CHEQUE", "NEFT", "RTGS", "UPI"];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export default function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Payment form state
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("CASH");
  const [payDate, setPayDate] = useState(new Date().toISOString().split("T")[0]);
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [paySubmitting, setPaySubmitting] = useState(false);
  const [payError, setPayError] = useState("");

  function fetchInvoice() {
    fetch(`/api/customer-invoices/${id}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setInvoice(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    fetchInvoice();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!invoice || !payAmount || !payDate) return;

    const amt = parseFloat(payAmount);
    const remaining = invoice.amount - invoice.paidAmount;
    if (amt > remaining) {
      setPayError(`Amount exceeds remaining balance of ${formatCurrency(remaining)}`);
      return;
    }

    setPaySubmitting(true);
    setPayError("");

    try {
      const res = await fetch("/api/customer-payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: invoice.customerId,
          invoiceId: invoice.id,
          amount: amt,
          paymentMode: payMode,
          paymentDate: payDate,
          referenceNo: payRef || undefined,
          notes: payNotes || undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to record payment");

      // Reset form and refresh
      setShowPaymentForm(false);
      setPayAmount("");
      setPayMode("CASH");
      setPayDate(new Date().toISOString().split("T")[0]);
      setPayRef("");
      setPayNotes("");
      setLoading(true);
      fetchInvoice();
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPaySubmitting(false);
    }
  }

  if (loading) {
    return <SkeletonList count={5} type="card" />;
  }

  if (!invoice) return (
    <div className="text-center py-12">
      <p className="text-sm text-slate-400">Invoice not found</p>
      <Link href="/receivables" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
        Back to Receivables
      </Link>
    </div>
  );

  const remaining = invoice.amount - invoice.paidAmount;
  const isOverdue = new Date(invoice.dueDate) < new Date() && remaining > 0;
  const paidPercent = Math.min(100, (invoice.paidAmount / invoice.amount) * 100);

  const whatsappLink = invoice.customer.phone
    ? `https://wa.me/91${invoice.customer.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
        `Reminder: Invoice ${invoice.invoiceNo} for ${formatCurrency(remaining)} is ${isOverdue ? "overdue" : "pending"}. Due: ${new Date(invoice.dueDate).toLocaleDateString("en-IN")}. Please arrange payment. Thank you.`
      )}`
    : null;

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/receivables"
        backLabel="Receivables"
        eyebrow={invoice.customer.name}
        title={<span className="tabular-nums">{invoice.invoiceNo}</span>}
        badge={
          <Badge variant={invoice.status === "PAID" ? "success" : isOverdue ? "danger" : "warning"}>
            {isOverdue ? "OVERDUE" : invoice.status.replace(/_/g, " ")}
          </Badge>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <KpiTile label="Total Invoice" value={formatCurrency(invoice.amount)} tone="neutral" />
        <KpiTile label="Collected" value={formatCurrency(invoice.paidAmount)} tone="success" />
        <KpiTile
          label="Balance Due"
          value={remaining > 0 ? formatCurrency(remaining) : "₹0"}
          tone={remaining > 0 ? "danger" : "success"}
        />
      </div>

      {/* Progress & Dates Card */}
      <Card className={isOverdue ? "border-red-200" : ""}>
        <CardContent className="p-4 space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
              <span>Collection Progress</span>
              <span className="font-semibold text-slate-800">{Math.round(paidPercent)}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div className="bg-green-600 h-2 rounded-full transition-all" style={{ width: `${paidPercent}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-sm">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Invoice Date</span>
              <p className="font-semibold text-slate-900 tabular-nums mt-0.5">{new Date(invoice.invoiceDate).toLocaleDateString("en-IN")}</p>
            </div>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Due Date</span>
              <p className={`font-semibold tabular-nums mt-0.5 ${isOverdue ? "text-red-700" : "text-slate-900"}`}>{new Date(invoice.dueDate).toLocaleDateString("en-IN")}</p>
            </div>
          </div>
          {invoice.notes && <p className="text-xs text-slate-500 border-t border-slate-100 pt-2">{invoice.notes}</p>}
        </CardContent>
      </Card>

      {/* Actions */}
      {remaining > 0 && (
        <div className="flex gap-2">
          <Button
            type="button"
            variant="primary"
            onClick={() => setShowPaymentForm(!showPaymentForm)}
            className="flex-1 min-h-[48px] gap-2"
          >
            <CreditCard className="h-4 w-4" /> Record Payment
          </Button>
          {whatsappLink && (
            <a href={whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="Send WhatsApp reminder"
              className="flex items-center justify-center min-h-[48px] w-12 rounded-lg border border-green-300 text-green-700 hover:bg-green-50 focus-ring">
              <MessageSquare className="h-4 w-4" />
            </a>
          )}
          {invoice.customer.phone && (
            <a href={`tel:${invoice.customer.phone}`} aria-label="Call customer"
              className="flex items-center justify-center min-h-[48px] w-12 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-ring">
              <Phone className="h-4 w-4" />
            </a>
          )}
        </div>
      )}

      {/* Inline Payment Form */}
      {showPaymentForm && remaining > 0 && (
        <Card className="border-slate-300">
          <CardContent className="p-4">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Record Customer Payment</h2>
            {payError && <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded-lg mb-3">{payError}</div>}
            <form onSubmit={handleRecordPayment} className="space-y-3.5">
              <div>
                <label htmlFor="cust-pay-amt" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Amount (₹) *</label>
                <Input
                  id="cust-pay-amt"
                  type="number"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  min="0.01"
                  step="0.01"
                  className="text-lg font-bold min-h-[44px] tabular-nums"
                />
                <p className="text-xs text-slate-500 mt-1 tabular-nums">Remaining: {formatCurrency(remaining)}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">Payment Mode *</label>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Payment mode">
                  {PAYMENT_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={payMode === mode}
                      onClick={() => setPayMode(mode)}
                      className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold border transition-colors ${
                        payMode === mode ? "bg-[#185ad8] text-white border-[#185ad8]" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cust-pay-date" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Payment Date *</label>
                  <Input id="cust-pay-date" type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} className="min-h-[44px] tabular-nums" />
                </div>

                <div>
                  <label htmlFor="cust-pay-ref" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Reference No</label>
                  <Input id="cust-pay-ref" autoCorrect="off" autoCapitalize="none" spellCheck={false} placeholder="Cheque/UTR/Transaction No" value={payRef} onChange={(e) => setPayRef(e.target.value)} className="min-h-[44px] font-mono tabular-nums" />
                </div>
              </div>

              <div>
                <label htmlFor="cust-pay-notes" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Notes</label>
                <textarea
                  id="cust-pay-notes"
                  placeholder="Any notes..."
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  rows={2}
                  className="flex w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <Button
                  type="submit"
                  variant="default"
                  disabled={!payAmount || !payDate || paySubmitting}
                  className="flex-1 min-h-[44px]"
                >
                  {paySubmitting ? "Recording..." : "Submit Payment"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setShowPaymentForm(false); setPayError(""); }}
                  className="min-h-[44px]"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Payment History */}
      <div>
        <h2 className="text-sm font-bold text-slate-900 mb-2">Payments ({invoice.payments.length})</h2>
        <div className="space-y-2">
          {invoice.payments.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-green-700 tabular-nums">{formatCurrency(p.amount)}</p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                    {p.paymentMode} · {new Date(p.paymentDate).toLocaleDateString("en-IN")}
                    {p.referenceNo ? <span className="font-mono"> · Ref: {p.referenceNo}</span> : ""}
                  </p>
                  {p.notes && <p className="text-xs text-slate-400 mt-0.5">{p.notes}</p>}
                </div>
                <span className="text-xs text-slate-400 shrink-0 ml-2">{p.recordedBy.name}</span>
              </CardContent>
            </Card>
          ))}
          {invoice.payments.length === 0 && (
            <Card>
              <CardContent className="py-6 text-center">
                <p className="text-xs text-slate-400">No payments recorded</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
