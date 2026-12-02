"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { WorkbenchHeader } from "@/components/ui/workbench";

export default function NewVendorPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "", code: "", gstin: "", pan: "",
    addressLine1: "", city: "", state: "", pincode: "",
    phone: "", email: "", whatsappNumber: "",
    paymentTermDays: 30, creditLimit: 0,
    cdTermsDays: 0, cdPercentage: 0,
  });

  function update(field: string, value: string | number) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.code) return;

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to create vendor");
      router.push("/vendors");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  const disabled = !form.name || !form.code || submitting;

  return (
    <div className="space-y-4 max-w-2xl">
      <WorkbenchHeader
        backHref="/vendors"
        backLabel="Vendors"
        eyebrow="Supplier Directory"
        title="Add Vendor"
        subtitle="Register a new brand or spare-parts supplier with GSTIN, credit terms, and cash discount rules."
      />

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg">{error}</div>
      )}

      <Card>
        <CardContent className="p-4 sm:p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="vendor-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Vendor Name *</label>
                <Input id="vendor-name" className="min-h-[44px]" placeholder="Hero Cycles Ltd" value={form.name} onChange={(e) => update("name", e.target.value)} required />
              </div>
              <div>
                <label htmlFor="vendor-code" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Code *</label>
                <Input id="vendor-code" autoCorrect="off" autoCapitalize="none" spellCheck={false} className="min-h-[44px] font-mono uppercase" placeholder="HERO" value={form.code} onChange={(e) => update("code", e.target.value.toUpperCase())} required />
              </div>
              <div>
                <label htmlFor="vendor-gstin" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">GSTIN</label>
                <Input id="vendor-gstin" autoCorrect="off" autoCapitalize="none" spellCheck={false} className="min-h-[44px] font-mono uppercase tabular-nums" placeholder="22AAAAA0000A1Z5" value={form.gstin} onChange={(e) => update("gstin", e.target.value.toUpperCase())} />
              </div>
            </div>

            <div>
              <label htmlFor="vendor-pan" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">PAN</label>
              <Input id="vendor-pan" autoCorrect="off" autoCapitalize="none" spellCheck={false} className="min-h-[44px] font-mono uppercase tabular-nums" placeholder="AAAAA0000A" value={form.pan} onChange={(e) => update("pan", e.target.value.toUpperCase())} />
            </div>

            <div>
              <label htmlFor="vendor-address" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Address</label>
              <Input id="vendor-address" autoComplete="street-address" className="min-h-[44px]" placeholder="Street address" value={form.addressLine1} onChange={(e) => update("addressLine1", e.target.value)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="vendor-city" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">City</label>
                <Input id="vendor-city" className="min-h-[44px]" value={form.city} onChange={(e) => update("city", e.target.value)} />
              </div>
              <div>
                <label htmlFor="vendor-state" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">State</label>
                <Input id="vendor-state" className="min-h-[44px]" value={form.state} onChange={(e) => update("state", e.target.value)} />
              </div>
              <div>
                <label htmlFor="vendor-pincode" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Pincode</label>
                <Input id="vendor-pincode" autoComplete="postal-code" className="min-h-[44px] tabular-nums" inputMode="numeric" value={form.pincode} onChange={(e) => update("pincode", e.target.value)} maxLength={6} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="vendor-phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Phone</label>
                <Input id="vendor-phone" autoComplete="tel" className="min-h-[44px] tabular-nums" type="tel" inputMode="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
              </div>
              <div>
                <label htmlFor="vendor-whatsapp" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">WhatsApp</label>
                <Input id="vendor-whatsapp" className="min-h-[44px] tabular-nums" type="tel" inputMode="tel" value={form.whatsappNumber} onChange={(e) => update("whatsappNumber", e.target.value)} />
              </div>
            </div>

            <div>
              <label htmlFor="vendor-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Email</label>
              <Input id="vendor-email" autoComplete="email" autoCorrect="off" autoCapitalize="none" spellCheck={false} className="min-h-[44px]" type="email" inputMode="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label htmlFor="vendor-terms" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Payment Terms (days)</label>
                <Input id="vendor-terms" className="min-h-[44px] tabular-nums" type="number" inputMode="numeric" value={form.paymentTermDays} onChange={(e) => update("paymentTermDays", parseInt(e.target.value) || 0)} />
              </div>
              <div>
                <label htmlFor="vendor-credit" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">Credit Limit (₹)</label>
                <Input id="vendor-credit" className="min-h-[44px] tabular-nums" type="number" inputMode="decimal" value={form.creditLimit} onChange={(e) => update("creditLimit", parseFloat(e.target.value) || 0)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="vendor-cd-days" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">CD Terms (days)</label>
                <Input id="vendor-cd-days" className="min-h-[44px] tabular-nums" type="number" inputMode="numeric" value={form.cdTermsDays} onChange={(e) => update("cdTermsDays", parseInt(e.target.value) || 0)} />
              </div>
              <div>
                <label htmlFor="vendor-cd-pct" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">CD %</label>
                <Input id="vendor-cd-pct" className="min-h-[44px] tabular-nums" type="number" inputMode="decimal" step="0.1" value={form.cdPercentage} onChange={(e) => update("cdPercentage", parseFloat(e.target.value) || 0)} />
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <Button type="submit" variant="success" size="lg" disabled={disabled} className="w-full min-h-[48px]">
                {submitting ? "Creating..." : "Create Vendor"}
              </Button>
              {!form.name || !form.code ? (
                <p className="text-xs text-slate-500 text-center">Vendor name and code are required.</p>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
