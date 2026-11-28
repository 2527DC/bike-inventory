"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { WorkbenchHeader } from "@/components/ui/workbench";

interface CustomerOption { id: string; name: string; phone?: string; }

export default function NewInvoicePage() {
  const router = useRouter();

  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/customers?limit=100")
      .then((r) => r.json())
      .then((res) => { if (res.success) setCustomers(res.data); })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId || !invoiceNo || !invoiceDate || !dueDate || !amount) return;

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/customer-invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          invoiceNo,
          invoiceDate,
          dueDate,
          amount: parseFloat(amount),
          notes: notes || undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to create invoice");
      router.push("/receivables");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  const disabled = !customerId || !invoiceNo || !invoiceDate || !dueDate || !amount || submitting;

  return (
    <div className="space-y-4 max-w-xl">
      <WorkbenchHeader
        backHref="/receivables"
        backLabel="Receivables"
        eyebrow="Accounts Receivable"
        title="New Customer Invoice"
        subtitle="Record an open receivable invoice against a registered customer."
      />

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg">{error}</div>}

      <Card>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Customer Dropdown */}
            <div>
              <label htmlFor="rec-customer" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Customer *</label>
              <select
                id="rec-customer"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="flex min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.phone ? ` (${c.phone})` : ""}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Customer not listed? Import their Zoho invoice or open a service job.
              </p>
            </div>

            {/* Invoice No */}
            <div>
              <label htmlFor="rec-inv-no" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Invoice No *</label>
              <Input
                id="rec-inv-no"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="min-h-[44px] font-mono tabular-nums"
                placeholder="INV-001"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Invoice Date */}
              <div>
                <label htmlFor="rec-inv-date" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Invoice Date *</label>
                <Input id="rec-inv-date" className="min-h-[44px] tabular-nums" type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
              </div>

              {/* Due Date */}
              <div>
                <label htmlFor="rec-due-date" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Due Date *</label>
                <Input id="rec-due-date" className="min-h-[44px] tabular-nums" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
            </div>

            {/* Amount */}
            <div>
              <label htmlFor="rec-amount" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Amount (₹) *</label>
              <Input
                id="rec-amount"
                type="number"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="0.01"
                step="0.01"
                className="min-h-[44px] text-lg font-bold tabular-nums"
              />
            </div>

            {/* Notes */}
            <div>
              <label htmlFor="rec-notes" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Notes</label>
              <textarea
                id="rec-notes"
                placeholder="Any notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="flex min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="space-y-1.5 pt-1">
              <Button
                type="submit"
                variant="crimson"
                size="lg"
                disabled={disabled}
                className="w-full min-h-[48px]"
              >
                {submitting ? "Creating..." : "Create Invoice"}
              </Button>
              {!customerId || !invoiceNo || !invoiceDate || !dueDate || !amount ? (
                <p className="text-xs text-slate-500 text-center">Customer, invoice no, dates and amount are required.</p>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
