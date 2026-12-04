"use client";

import { useState, useEffect, useCallback, use } from "react";
import Link from "next/link";
import { Check, Download, Send, MessageSquare, Undo2, XCircle, SendHorizonal, Mail, FileText, CheckCircle2, FileCheck2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { SkeletonList } from "@/components/ui/skeleton";
import { apiFetch, apiTry } from "@/lib/api-client";
import { usePermissions } from "@/lib/use-permissions";
import { SendToVendorSheet, type SendResult } from "./_components/send-to-vendor-sheet";
import { ActionConfirmation } from "@/components/ui/action-confirmation";
import { createLogger } from "@/lib/logger";

const log = createLogger("purchase-orders:detail");

/** Tooltip on Send / Resend when SMTP is missing; the visible amber line says the same. */
const SMTP_MISSING_TITLE = "Email to vendors is not set up — Settings › Notifications › Email (PO sending)";

interface PODetail {
  id: string;
  poNumber: string;
  status: string;
  // No subtotal / gstTotal / grandTotal: a purchase order shows no price, on every PO, older
  // ones included (plan 1509-po-product-and-quantity-only, R8 / Q8). The API still returns them.
  orderDate: string;
  expectedDate?: string;
  notes?: string;
  // Written by the mark-sent route (and by P12's email send). They have existed on the header
  // since MIG-1a and were written by NOTHING before P9 — a PO could read SENT_TO_VENDOR with
  // every column recording the send still null.
  sentAt?: string | null;
  sentVia?: string | null;
  sendCount?: number;
  sentToEmail?: string | null;
  sentBy?: { name: string } | null;
  vendor: {
    name: string;
    code: string;
    whatsappNumber?: string;
    phone?: string;
    email?: string | null;
  };
  items: Array<{
    id: string;
    quantity: number;
    receivedQty: number;
    /** The description as ordered — the sheet's item name, or the product's name for older lines. */
    name: string;
    /** Null for a line raised from the vendor's sheet (plan 0909, D2). */
    product: { name: string; sku: string; currentStock: number; hsnCode?: string | null; gstRate?: number | null } | null;
  }>;
  createdBy: { name: string };
  approvedBy?: { name: string };
  approvedAt?: string;
}

export default function PurchaseOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [po, setPo] = useState<PODetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sendOpen, setSendOpen] = useState(false);
  const [sendResult, setSendResult] = useState<SendResult | null>(null);
  // null while unknown — the button is not disabled on a guess, only on a real answer.
  const [emailReady, setEmailReady] = useState<{ emailReady: boolean; reason: string | null } | null>(null);

  // This screen had NO permission checks of any kind before P9. Approve was shown to
  // everyone, and because the handlers used bare fetch with no !success branch, a 403 came
  // back and nothing happened at all — the error banner below was unreachable code.
  const { canEdit, canApprove, canView } = usePermissions();
  const mayEdit = canEdit("purchase_orders");
  // Who can fix SMTP decides the wording of the "not set up" line — cosmetic only.
  const maySetUpSmtp = canView("settings_notifications");
  const mayApprove = canApprove("purchase_orders");

  const load = useCallback(() => {
    setLoading(true);
    apiTry<PODetail>(`/api/purchase-orders/${id}`)
      .then(({ data, error }) => {
        setPo(data);
        setLoadError(data ? null : error);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Asked once. /api/notifications/config is gated on settings_notifications.view, which a
  // purchasing clerk does not hold — hence the separate requireAuth status route. A failure
  // here leaves emailReady null, and the button stays enabled: better to attempt a send and
  // get a real 503 than to grey out the only way to send because a status check hiccuped.
  useEffect(() => {
    apiTry<{ emailReady: boolean; reason: string | null }>("/api/notifications/status").then(
      ({ data }) => { if (data) setEmailReady(data); }
    );
  }, []);

  /**
   * Every action re-reads the PO instead of patching the status locally.
   *
   * The old handlers did `setPo(prev => ({ ...prev, status }))`, which is a guess about what
   * the server did. It is wrong for approve (approvedBy and approvedAt come back), wrong for
   * mark-sent (sentAt, sentVia, sendCount), and wrong for re-open (the approval is cleared).
   * A refetch is one extra request on an action somebody tapped deliberately.
   */
  async function runAction(fn: () => Promise<unknown>, label: string) {
    setActionLoading(true);
    setActionError("");
    try {
      await fn();
      load();
    } catch (e) {
      const message = e instanceof Error ? e.message : `${label} failed`;
      log.error("po action failed", { poId: id, action: label, message });
      setActionError(message);
    } finally {
      setActionLoading(false);
    }
  }

  /**
   * Who the sheet prefills: the vendor's own address, as the server uses. The fallback to a
   * VendorContact went with plan 2109 (R28).
   */
  const defaultRecipient = po?.vendor.email ?? null;

  const submitForApproval = () =>
    runAction(() => apiFetch(`/api/purchase-orders/${id}`, { method: "PUT", json: { status: "PENDING_APPROVAL" } }), "Submit");

  const approve = () =>
    runAction(() => apiFetch(`/api/purchase-orders/${id}/approve`, { method: "POST", json: {} }), "Approve");

  const sendBackToDraft = () =>
    runAction(() => apiFetch(`/api/purchase-orders/${id}`, { method: "PUT", json: { status: "DRAFT" } }), "Send back to draft");

  const markSent = (channel: "WHATSAPP" | "MANUAL") =>
    runAction(() => apiFetch(`/api/purchase-orders/${id}/mark-sent`, { method: "POST", json: { channel } }), "Mark sent");

  const markInvoiced = () =>
    runAction(() => apiFetch(`/api/purchase-orders/${id}`, { method: "PUT", json: { status: "INVOICED" } }), "Mark invoiced");

  const cancel = () =>
    runAction(() => apiFetch(`/api/purchase-orders/${id}`, { method: "PUT", json: { status: "CANCELLED" } }), "Cancel");

  function getWhatsAppLink() {
    if (!po?.vendor.whatsappNumber) return null;
    const phone = `91${po.vendor.whatsappNumber.replace(/\D/g, "").slice(-10)}`;
    const itemsList = po.items
      .map((i) => `- ${i.name || i.product?.name || "Item"}${i.product ? ` (${i.product.sku})` : ""}: ${i.quantity} pcs`)
      .join("\n");
    // Plain text on purpose — no WhatsApp markup (the `*bold*` asterisks it used to carry).
    // Owner, 9 Sep 2026: "the WhatsApp export should be in normal text format".
    // Product and quantity only — no per-line price and no total (plan
    // 1509-po-product-and-quantity-only, R7).
    const msg = encodeURIComponent(
      `Purchase Order: ${po.poNumber}\n\nDear ${po.vendor.name},\n\nPlease find our order below:\n\n${itemsList}\n\n${po.expectedDate ? `Expected by: ${new Date(po.expectedDate).toLocaleDateString("en-IN")}\n\n` : ""}Please confirm.`
    );
    return `https://wa.me/${phone}?text=${msg}`;
  }

  if (loading) {
    return (
      <div className="pt-2">
        <SkeletonList count={5} type="card" />
      </div>
    );
  }

  if (!po) return (
    <div className="text-center py-12">
      {/* A failed load and a genuinely missing PO used to look identical, because the fetch
          swallowed its error. An expired session read as "PO not found". */}
      <p className="text-sm text-slate-400">{loadError ?? "PO not found"}</p>
      {loadError && (
        <button onClick={load} className="text-sm text-blue-600 hover:underline mt-2 block mx-auto min-h-[44px]">
          Try again
        </button>
      )}
      <Link href="/purchase-orders" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
        Back to Purchase Orders
      </Link>
    </div>
  );

  const whatsappLink = getWhatsAppLink();

  return (
    <div className="space-y-4 pb-24 sm:pb-8">
      {actionError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs text-red-700">
          {actionError}
          <button type="button" onClick={() => setActionError("")} className="ml-2 underline">dismiss</button>
        </div>
      )}

      <WorkbenchHeader
        backHref="/purchase-orders"
        backLabel="Purchase Orders"
        eyebrow="Purchase Order"
        title={<span className="tabular-nums">{po.poNumber}</span>}
        badge={
          <Badge
            variant={
              po.status === "RECEIVED" || po.status === "APPROVED"
                ? "success"
                : po.status === "INVOICED"
                  ? "info"
                  : po.status === "CANCELLED"
                    ? "danger"
                    : "warning"
            }
          >
            {po.status.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase())}
          </Badge>
        }
        subtitle={
          <span className="tabular-nums">
            {po.vendor.name} ({po.vendor.code})
          </span>
        }
        actions={
          <a
            href={`/api/purchase-orders/${id}/pdf`}
            download
            aria-label={`Download ${po.poNumber} as PDF`}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 shrink-0 transition-colors focus-ring"
          >
            <Download className="h-4 w-4" />
            <span>Download PDF</span>
          </a>
        }
      />

      {/* ─── Actions, by state ────────────────────────────────────────────────────────────
          Every button here matches an edge in PO_TRANSITIONS (src/lib/purchase-orders/status.ts)
          and is gated on the SAME permission the route demands. */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
        {po.status === "DRAFT" && mayEdit && (
          <Button variant="primary" onClick={submitForApproval} disabled={actionLoading} className="col-span-2 sm:flex-1 min-h-[46px] sm:min-h-[44px]">
            <SendHorizonal className="h-4 w-4 mr-1.5" /> Submit for approval
          </Button>
        )}

        {po.status === "PENDING_APPROVAL" && (
          <>
            <Button
              variant="success"
              onClick={approve}
              disabled={actionLoading || !mayApprove}
              title={mayApprove ? undefined : "You do not have permission to approve purchase orders"}
              className="col-span-2 sm:flex-1 min-h-[46px] sm:min-h-[44px] disabled:opacity-50"
            >
              <Check className="h-4 w-4 mr-1.5" /> Approve
            </Button>
            {mayEdit && (
              <Button onClick={sendBackToDraft} disabled={actionLoading} variant="outline" className="sm:flex-1 min-h-[44px]">
                <Undo2 className="h-4 w-4 mr-1.5" /> Draft
              </Button>
            )}
          </>
        )}

        {po.status === "APPROVED" && mayEdit && (
          <>
            <Button
              onClick={markInvoiced}
              disabled={actionLoading}
              className="col-span-2 sm:flex-1 min-h-[46px] sm:min-h-[44px] bg-[#185ad8] hover:bg-[#134ab5] text-white"
            >
              <FileCheck2 className="h-4 w-4 mr-1.5" /> Mark Invoiced
            </Button>
            <Button
              variant="outline"
              onClick={() => setSendOpen(true)}
              disabled={actionLoading || emailReady?.emailReady === false}
              title={emailReady?.emailReady === false ? SMTP_MISSING_TITLE : undefined}
              className="sm:flex-1 min-h-[44px]"
            >
              <Mail className="h-4 w-4 mr-1.5" /> Send email
            </Button>
            <Button onClick={() => markSent("MANUAL")} disabled={actionLoading} variant="outline" className="sm:flex-1 min-h-[44px]">
              <Send className="h-4 w-4 mr-1.5" /> Mark sent
            </Button>
            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { void markSent("WHATSAPP"); }}
                className="sm:flex-1"
              >
                <Button variant="outline" className="w-full min-h-[44px] text-green-700 border-green-300 hover:bg-green-50">
                  <MessageSquare className="h-4 w-4 mr-1.5" /> WhatsApp
                </Button>
              </a>
            )}
            <Button onClick={sendBackToDraft} disabled={actionLoading} variant="outline" className="sm:flex-1 min-h-[44px]">
              <Undo2 className="h-4 w-4 mr-1.5" /> Re-open
            </Button>
          </>
        )}

        {po.status === "SENT_TO_VENDOR" && mayEdit && (
          <>
            <Button
              onClick={markInvoiced}
              disabled={actionLoading}
              variant="primary"
              className="col-span-2 sm:flex-1 min-h-[46px] sm:min-h-[44px]"
            >
              <FileCheck2 className="h-4 w-4 mr-1.5" /> Mark Invoiced
            </Button>
            <Button
              onClick={() => setSendOpen(true)}
              disabled={actionLoading || emailReady?.emailReady === false}
              title={emailReady?.emailReady === false ? SMTP_MISSING_TITLE : undefined}
              className="sm:flex-1 min-h-[44px]"
              variant="outline"
            >
              <Mail className="h-4 w-4 mr-1.5" /> Resend
            </Button>
            {whatsappLink && (
              <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="sm:flex-1">
                <Button variant="outline" className="w-full min-h-[44px] text-green-700 border-green-300 hover:bg-green-50">
                  <MessageSquare className="h-4 w-4 mr-1.5" /> WhatsApp
                </Button>
              </a>
            )}
          </>
        )}

        {mayEdit && !["RECEIVED", "CANCELLED", "INVOICED"].includes(po.status) && (
          <Button
            onClick={cancel}
            disabled={actionLoading}
            variant="outline"
            className="sm:flex-1 min-h-[44px] text-red-700 border-red-300 hover:bg-red-50"
          >
            <XCircle className="h-4 w-4 mr-1.5" /> Cancel PO
          </Button>
        )}
      </div>

      {/* Warning Banner when SMTP is not set up (S046 W) */}
      {emailReady?.emailReady === false && mayEdit && (po.status === "APPROVED" || po.status === "SENT_TO_VENDOR") && (
        <div role="status" className="flex items-start gap-2.5 rounded-lg border border-[#efdca7] bg-[#fff6dd] px-3.5 py-2.5 text-xs text-[#865400]">
          <Mail className="h-4 w-4 shrink-0 mt-0.5 text-[#865400]" />
          <p>
            <strong>Email to vendors is not set up.</strong>{" "}
            {maySetUpSmtp ? (
              <>
                Set up SMTP in{" "}
                <Link href="/settings/notifications" className="font-semibold underline">
                  Settings › Notifications › Email (PO sending)
                </Link>{" "}
                to send POs by email.
              </>
            ) : (
              "Ask an admin to set up SMTP in Settings › Notifications to send POs by email."
            )}{" "}
            {po.status === "APPROVED" && "Until then, use Mark sent once you have sent it another way."}
          </p>
        </div>
      )}

      {po.status === "APPROVED" && !po.sentAt && emailReady?.emailReady !== false && (
        <p className="text-xs text-slate-500">
          Approved but not yet sent. Send it to the vendor, record that you sent it another way, or mark invoiced once billed.
        </p>
      )}

      {po.status === "INVOICED" && (
        <div className="rounded-lg border border-blue-200 bg-[#edf4ff] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-[#185ad8] shrink-0" />
            <span>
              <strong>PO marked Invoiced.</strong> Upload the supplier tax bill and receive stock separately on{" "}
              <strong>1 Inward</strong>.
            </span>
          </div>
          <Link href="/inbound" className="font-semibold text-[#185ad8] hover:underline">
            Go to 1 Inward →
          </Link>
        </div>
      )}

      {sendOpen && (
      <SendToVendorSheet
        open={sendOpen}
        poId={id}
        poNumber={po.poNumber}
        vendorName={po.vendor.name}
        defaultTo={defaultRecipient}
        alreadySent={po.status === "SENT_TO_VENDOR"}
        onClose={() => setSendOpen(false)}
        onSent={(result) => {
          setSendOpen(false);
          setSendResult(result);
          load();
        }}
      />
      )}

      {sendResult && (
        <ActionConfirmation
          open
          onClose={() => setSendResult(null)}
          type="success"
          title="Sent to vendor"
          referenceId={po.poNumber}
          items={[
            { label: "Sent to", value: sendResult.to },
            { label: "Attachment", value: sendResult.filename },
            ...(sendResult.sendCount > 1
              ? [{ label: "Send", value: `${sendResult.sendCount} of this order` }]
              : []),
          ]}
          details={
            sendResult.messageId
              ? "The mail server accepted it. A reply from the vendor comes back to your inbox."
              : "The mail server accepted it, but returned no message id."
          }
        />
      )}

      {/* Main Details Bento Layout (S046 W: 8 cols primary / 4 cols attachment & vendor) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Primary Panel: Metadata & Items */}
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Order Date</span>
                  <p className="font-semibold text-slate-900 tabular-nums mt-0.5">{new Date(po.orderDate).toLocaleDateString("en-IN")}</p>
                </div>
                {po.expectedDate && (
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Expected</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="font-semibold text-slate-900 tabular-nums">{new Date(po.expectedDate).toLocaleDateString("en-IN")}</p>
                      <Badge variant="info" className="text-[10px]">Promise</Badge>
                    </div>
                  </div>
                )}
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Created By</span>
                  <p className="font-semibold text-slate-900 mt-0.5">{po.createdBy.name}</p>
                </div>
                {po.approvedBy && (
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Approved By</span>
                    <p className="font-semibold text-slate-900 mt-0.5">{po.approvedBy.name}</p>
                  </div>
                )}
                {po.sentAt && (
                  <div className="col-span-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Sent</span>
                    <p className="text-slate-800 text-xs sm:text-sm mt-0.5 tabular-nums">
                      {po.sentVia === "EMAIL" && po.sentToEmail
                        ? `By email to ${po.sentToEmail}`
                        : `Marked sent via ${(po.sentVia ?? "").toLowerCase() || "another channel"}`}
                      {" on "}
                      {new Date(po.sentAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      {po.sentBy?.name ? ` by ${po.sentBy.name}` : ""}
                      {(po.sendCount ?? 0) > 1 ? ` (${po.sendCount}×)` : ""}
                    </p>
                  </div>
                )}
              </div>
              {po.notes && <p className="text-xs text-slate-600 border-t border-slate-200 pt-2.5">{po.notes}</p>}
            </CardContent>
          </Card>

          {/* Items Section */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h2 className="text-sm font-bold text-slate-900">Items ({po.items.length})</h2>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  Total Qty: {po.items.reduce((acc, i) => acc + i.quantity, 0)} units
                </span>
              </div>
              <div className="divide-y divide-slate-200 mt-1">
                {po.items.map((item) => (
                  <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 break-words">{item.name || item.product?.name}</p>
                      {item.product && (
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {item.product.sku} · Stock: {item.product.currentStock}
                          {item.product.hsnCode ? ` · HSN: ${item.product.hsnCode}` : ""}
                          {item.product.gstRate != null ? ` (${item.product.gstRate}% GST)` : ""}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-bold text-slate-900">{item.quantity} units</p>
                      <p className="text-xs text-slate-500">Rcvd: {item.receivedQty}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Secondary Panel: Attachment & Vendor Summary (S046 W) */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Order Document</h2>
              <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="h-10 w-10 rounded-lg bg-[#edf4ff] border border-[#d5e4ff] text-[#185ad8] inline-flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 font-mono truncate">{po.poNumber}.pdf</p>
                  <p className="text-[11px] text-slate-500">Purchase Order PDF</p>
                </div>
              </div>
              <a
                href={`/api/purchase-orders/${id}/pdf`}
                download
                className="flex min-h-[44px] items-center justify-center gap-1.5 w-full rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-900 transition-colors focus-ring"
              >
                <Download className="h-4 w-4" />
                <span>Download PDF</span>
              </a>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900">Supplier</h2>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                <p className="text-sm font-semibold text-slate-900">{po.vendor.name}</p>
                <p className="text-xs font-mono text-slate-500">{po.vendor.code}</p>
                {po.vendor.email && (
                  <p className="text-xs text-slate-600 break-all">{po.vendor.email}</p>
                )}
                {po.sentAt && (
                  <div className="pt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-green-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Sent</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
