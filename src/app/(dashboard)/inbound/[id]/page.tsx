"use client";

import { useState, useEffect, use } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, CheckCircle2, Calendar, MapPin, Trash2, ShieldCheck, AlertTriangle, Info, Lock, Undo2, QrCode } from "lucide-react";
import { getStatusColor, getStatusLabel } from "@/lib/status-colors";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonList } from "@/components/ui/skeleton";
import { ActionConfirmation } from "@/components/ui/action-confirmation";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { SupervisorHelpButton } from "@/components/ui/supervisor-help-button";
import { usePermissions } from "@/lib/use-permissions";
import { useWarehouses } from "@/hooks/use-sites";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { formatDateTime } from "@/lib/utils";
import { InboundReceiveSheet } from "./_components/inbound-receive-sheet";

const log = createLogger("inbound:detail");

interface LineItem {
  id: string;
  productName: string;
  product: {
    name: string;
    sku: string;
    brand?: { id: string; name: string } | null;
    category?: { id: string; name: string } | null;
  } | null;
  sku: string | null;
  quantity: number;
  rate: number;
  amount: number;
  hsn: string | null;
  isDelivered: boolean;
  deliveredQty: number | null;
  binId: string | null;
  bin: { id: string; code: string; name: string; location: string } | null;
  preBookedCustomerName: string | null;
  preBookedCustomerPhone: string | null;
  preBookedInvoiceNo: string | null;
  whatsAppSent: boolean;
  preBooking: { id: string; customerName: string; status: string } | null;
}

interface Bin {
  id: string;
  code: string;
  name: string;
  location: string;
}

/** What `GET /api/inbound/[id]/putaway` says about one line's bin. */
interface PutawayItemInfo {
  suggestedBin?: Bin | null;
  matchedRule?: { type: string; label: string } | null;
  /** A home-bin RULE matched (not the product-default fallback): the line is locked (R34). */
  ruleLocked?: boolean;
}

interface Shipment {
  id: string;
  shipmentNo: string;
  billNo: string;
  billImageUrl: string | null;
  billPdfUrl: string | null;
  billDate: string;
  expectedDeliveryDate: string;
  status: string;
  totalAmount: number;
  totalItems: number;
  approvedAt: string | null;
  approvedBy: { name: string } | null;
  // Sent back for correction (plan 1709, R25, Q17). `rejectedAt` set = it is with its creator,
  // not with an approver; Resubmit clears it and stamps `resubmittedAt`.
  rejectedAt: string | null;
  rejectionNote: string | null;
  resubmittedAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  brand: { name: string };
  createdBy: { name: string };
  deliveredBy: { name: string } | null;
  putawayBy: { name: string } | null;
  putawayAt: string | null;
  createdAt: string;
  lineItems: LineItem[];
  preBookings: { id: string; customerName: string; customerPhone: string | null; status: string; productName: string }[];
  vendorBillId: string | null;
  vendorBill: { vendorId: string } | null;
}

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

// Date only — for Bill Date and Expected Delivery, which are dates, not moments. The moments
// (created, approved, delivered, putaway) go through `formatDateTime` from @/lib/utils.
function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function InboundDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { warehouses } = useWarehouses();
  const { id } = use(params);
  const router = useRouter();
  const { data: session } = useSession();
  const { canEdit: canEditCheck, canApprove: canApproveCheck, canView } = usePermissions();
  // Line rate / amount / total are MONEY, so cost_price — not "is this person an admin".
  const isAdmin = canView("cost_price");
  const canDeliver = canEditCheck("inbound");
  const canApprove = canApproveCheck("inbound");

  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [bins, setBins] = useState<Bin[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [itemLoading, setItemLoading] = useState<string | null>(null);
  const [approveLoading, setApproveLoading] = useState(false);
  // Reject asks for a note before anything is sent (R25).
  const [showReject, setShowReject] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [successMsg, setSuccessMsg] = useState<{ shipmentNo: string; deliveredCount: number } | null>(null);
  const [actionError, setActionError] = useState("");
  const [issueModal, setIssueModal] = useState<{ lineItem: LineItem; } | null>(null);
  const [issueType, setIssueType] = useState<"SHORTAGE" | "DAMAGE" | "WRONG_ITEM" | "QUALITY">("SHORTAGE");
  const [issueNotes, setIssueNotes] = useState("");
  const [issueQty, setIssueQty] = useState(0);
  const [issueSaving, setIssueSaving] = useState(false);
  // The issue modal gets its OWN error. The page-level actionError rendered BEHIND the open
  // modal, so a failed report looked like the button doing nothing at all.
  const [issueError, setIssueError] = useState("");
  const [confirmation, setConfirmation] = useState<{
    type: "success" | "warning" | "error" | "info";
    title: string;
    referenceId: string;
    items?: Array<{ label: string; value: string }>;
    details?: string;
  } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  // "Applied to N · M kept by rule" after the bulk bin action (R1).
  const [bulkMessage, setBulkMessage] = useState("");
  const [guidedLineId, setGuidedLineId] = useState<string | null>(null);

  // Per-LINE bin selection: lineItemId → binId. One bin per line (plan
  // 1509-assembly-queue-single-bin-and-product-assembly-level, D2) — it used to be one bin per
  // unit, but the server only ever honoured the first, so a split line put everything there.
  const [binSelections, setBinSelections] = useState<Record<string, string>>({});
  // Putaway matched rule metadata per line item: lineItemId → { suggestedBin, matchedRule }
  const [putawayItems, setPutawayItems] = useState<Record<string, PutawayItemInfo>>({});
  // The warehouse sent with a receive: the route's schema requires one, and the server then
  // replaces it with the chosen BIN's own warehouse (D2). Was DEFAULT_STOCK_LOCATION; there is
  // no default warehouse any more — the API rejects a missing one rather than guessing.
  //
  // The first GODOWN (plan 0909-stock-store-and-warehouse-scoping, D5), else the first
  // warehouse of any kind. DERIVED, not state: the "Receive into" picker that let a person
  // change it went with the bin switch (plan 2109, Q27), so there is no choice left to keep —
  // and the effect that copied it into state was a set-state-in-effect.
  const receiveLocation = (warehouses.find((w) => w.kind === "GODOWN") ?? warehouses[0])?.id ?? "";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [shipRes, binRes, putawayRes] = await Promise.all([
        apiTry<Shipment>(`/api/inbound/${id}`),
        apiTry<Bin[]>("/api/bins"),
        apiTry<{ items: Array<{ id: string } & PutawayItemInfo> }>(`/api/inbound/${id}/putaway`),
      ]);
      if (cancelled) return;
      if (shipRes.error) {
        log.error("could not load shipment", { shipmentId: id, message: shipRes.error });
        setActionError(shipRes.error);
      } else if (shipRes.data) {
        setShipment(shipRes.data);
      }
      if (binRes.error) log.warn("could not load bins", { shipmentId: id, message: binRes.error });
      if (binRes.data) setBins(binRes.data);
      if (putawayRes.error) {
        log.warn("could not load home bin suggestions", { shipmentId: id, message: putawayRes.error });
      }
      if (putawayRes.data?.items) {
        const initialBins: Record<string, string> = {};
        const suggestionsMap: Record<string, PutawayItemInfo> = {};
        for (const it of putawayRes.data.items) {
          suggestionsMap[it.id] = {
            suggestedBin: it.suggestedBin,
            matchedRule: it.matchedRule,
            ruleLocked: it.ruleLocked,
          };
          // The suggestion is the line's pre-selected bin. For a rule-matched line it is also
          // the ONLY bin (R34) — `binForLine` reads the rule's bin, not this selection.
          if (it.suggestedBin?.id) initialBins[it.id] = it.suggestedBin.id;
        }
        setPutawayItems(suggestionsMap);
        setBinSelections((prev) => ({ ...initialBins, ...prev }));
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [id]);

  const refreshShipment = async () => {
    const { data, error } = await apiTry<Shipment>(`/api/inbound/${id}`);
    if (error) {
      log.error("could not refresh shipment", { shipmentId: id, message: error });
      setActionError(error);
    } else if (data) {
      setShipment(data);
    }
  };

  // A home-bin RULE matched this line (R34): its bin is locked to the rule's.
  const isRuleLocked = (lineItemId: string) =>
    Boolean(putawayItems[lineItemId]?.ruleLocked && putawayItems[lineItemId]?.suggestedBin?.id);

  // The bin a line will be received into: the rule's when locked, otherwise the selection.
  const binForLine = (lineItemId: string): string =>
    isRuleLocked(lineItemId)
      ? putawayItems[lineItemId].suggestedBin?.id ?? ""
      : binSelections[lineItemId] || "";

  // The whole line goes into this one bin (D2).
  const setBinForLine = (lineItemId: string, binId: string) => {
    setBinSelections((prev) => ({ ...prev, [lineItemId]: binId }));
  };

  // The `|| isAdmin` bypass is DELETED, not mapped to a permission (plan §8 Q3).
  //
  // It let an admin see the receive controls on a shipment NOBODY had approved, so stock
  // entered inventory with approvedAt and approvedBy still null and the record showed no
  // authoriser. It saved exactly one click — and that click IS the audit record.
  //
  // The API never implemented the bypass either, and now it actively refuses: the receive
  // branch of PUT /api/inbound/[id] returns 403 when `approvedAt` is null. That gate is new —
  // the per-line route previously had NO approval check at all, so this button being hidden
  // was the only thing standing between an unapproved shipment and inventory.
  const isApproved = !!shipment?.approvedAt;
  // Sent back to whoever raised it (R25). While this is true the shipment is theirs to fix:
  // the approve gate is hidden and the API refuses an approval outright.
  const isReturned = !isApproved && !!shipment?.rejectedAt;

  // `apiTry`, not a raw fetch. An expired session answers a bare fetch with a 307 to /login and
  // 200 HTML, so `res.ok` is true and `.json()` throws "Unexpected token <" — which reads as a
  // server fault instead of "sign back in" (CLAUDE.md).
  const handleApprove = async () => {
    setApproveLoading(true);
    const { data, error } = await apiTry<{ message?: string }>(`/api/inbound/${id}/approve`, {
      method: "POST",
      json: {},
    });
    setApproveLoading(false);
    if (!data) {
      log.warn("shipment approval failed", { shipmentId: id, message: error });
      setActionError(error || "Approval failed");
      return;
    }
    setActionError("");
    await refreshShipment();
  };

  /** Send it back with a note (R25, Q17). The note is required — see the modal. */
  const handleReject = async () => {
    setApproveLoading(true);
    const { data, error } = await apiTry<{ message?: string }>(`/api/inbound/${id}/reject`, {
      method: "POST",
      json: { rejectionNote: rejectNote.trim() },
    });
    setApproveLoading(false);
    if (!data) {
      log.warn("shipment return failed", { shipmentId: id, message: error });
      setActionError(error || "Could not send this shipment back");
      return;
    }
    setActionError("");
    setShowReject(false);
    setRejectNote("");
    await refreshShipment();
  };

  /** Ask for approval again once it is fixed (R25). */
  const handleResubmit = async () => {
    setApproveLoading(true);
    const { data, error } = await apiTry<{ message?: string }>(`/api/inbound/${id}/resubmit`, {
      method: "POST",
      json: {},
    });
    setApproveLoading(false);
    if (!data) {
      log.warn("shipment resubmit failed", { shipmentId: id, message: error });
      setActionError(error || "Could not resubmit this shipment");
      return;
    }
    setActionError("");
    await refreshShipment();
  };

  // `handleReceiveLine` — the "dormant bins" receive with no bin, behind a confirmation — is
  // GONE (plan 2109-inbound-bins-navigation-fixes, R34 + Q27). Bin tracking is always on, every
  // line is received into a bin, and `handleMarkItemDelivered` below is the one receive path.
  // Mark All / Partial / Undo were already gone: the shipment finishes itself when the last
  // outstanding line is received.

  const handleWhatsApp = async (li: LineItem) => {
    if (!li.preBookedCustomerPhone) return;
    const phone = li.preBookedCustomerPhone.replace(/\D/g, "").slice(-10);
    const expectedDate = shipment ? formatDate(shipment.expectedDeliveryDate) : "soon";
    const message = `Hello ${li.preBookedCustomerName}, great news! Your ${li.productName} has been dispatched from the brand and is expected to arrive at our store by ${expectedDate}. We'll notify you once it's ready for pickup/delivery. - Bharath Cycle Hub`;
    window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(message)}`, "_blank");

    const { error } = await apiTry<{ updated: boolean }>(`/api/inbound/${id}`, {
      method: "PUT",
      json: { lineItemId: li.id, whatsAppSent: true },
    });
    if (error) log.warn("could not mark WhatsApp sent", { shipmentId: id, lineItemId: li.id, message: error });
  };

  // ONE line at a time, always into a bin (R34). A rule-matched line sends the rule's bin —
  // never a stale selection — because the server refuses any other with a 409.
  const handleMarkItemDelivered = async (li: LineItem) => {
    const binId = binForLine(li.id);
    if (!binId) {
      setConfirmation({
        type: "error",
        title: "Bin Assignment Required",
        referenceId: shipment?.shipmentNo || "",
        items: [
          { label: "Product", value: li.productName },
          { label: "Units", value: `${li.quantity}` },
        ],
        details: "Select the bin this line goes into before receiving it.",
      });
      return;
    }
    if (!receiveLocation) {
      log.warn("receive blocked: warehouses not loaded", { shipmentId: id, lineItemId: li.id });
      setActionError("Warehouses are still loading — try again in a moment.");
      return;
    }
    setItemLoading(li.id);
    // `warehouseId` because the route's schema requires it; the server records the stock in
    // the BIN's own warehouse (D2), so a Floor bin is not booked into the default godown.
    const { data, error } = await apiTry<{ updated: boolean; alreadyReceived: boolean; shipmentDelivered: boolean }>(
      `/api/inbound/${id}`,
      {
        method: "PUT",
        json: { lineItemId: li.id, deliveredQty: li.quantity, warehouseId: receiveLocation, binId },
        timeoutMs: 30_000,
      }
    );
    if (error) {
      log.error("mark delivered failed", { shipmentId: id, lineItemId: li.id, binId, message: error });
      setActionError(error);
    } else {
      setActionError("");
      setBinSelections((prev) => { const n = { ...prev }; delete n[li.id]; return n; });
      await refreshShipment();
      // The server says whether THAT receipt finished the shipment, so the completion message
      // cannot fire twice when two people receive the last two lines.
      if (data?.shipmentDelivered) {
        setSuccessMsg({ shipmentNo: shipment?.shipmentNo || "", deliveredCount: shipment?.lineItems.length || 0 });
      } else {
        setConfirmation({
          type: "success",
          title: "Item Received & Binned",
          referenceId: shipment?.shipmentNo || "",
          items: [
            { label: "Product", value: li.productName },
            { label: "Quantity", value: `${li.quantity} units` },
            { label: "Bin", value: bins.find((b) => b.id === binId)?.code || "Assigned" },
          ],
          details: `Bill: ${shipment?.billNo}`,
        });
      }
    }
    setItemLoading(null);
  };

  // `handlePutaway` (the after-delivery "Save Bin Assignment") is GONE — plan 2109, R34: no
  // line can be received without a bin, so there is nothing left to put away afterwards.

  // `handleRevert` is GONE with the Undo button and api/inbound/[id]/status.
  //
  // It set the shipment back to IN_TRANSIT without touching a single line item or removing
  // any stock, so "Undo" undid the label and left the received quantities in inventory —
  // the shipment then read as unreceived while its stock was already on the shelves. With
  // receiving per line there is nothing coherent for it to undo: a line that is in the
  // building is in the building, and a mistaken receipt is a stock correction (Report Issue
  // or a warehouse audit), not a status flip.

  const handleDelete = async () => {
    setShowDeleteConfirm(false);
    setActionLoading(true);
    // `apiTry`, not `fetch().then(r => r.json())` — an expired session answers with HTML and
    // the raw `.json()` threw "Unexpected token <" (CLAUDE.md).
    const { data, error } = await apiTry<{ deleted: boolean }>(`/api/inbound/${id}`, { method: "DELETE" });
    setActionLoading(false);
    if (data) {
      router.push("/inbound");
    } else {
      log.warn("shipment delete failed", { shipmentId: id, message: error });
      setConfirmation({
        type: "error",
        title: "Cannot Delete",
        referenceId: shipment?.shipmentNo || "",
        details: error || "Cannot delete shipment",
      });
    }
  };

  // Reports to the NEW inbound-scoped route, which fixes all three reasons this never worked:
  //   * it was gated on vendor_issues.create, which no seeded role held -> 403;
  //   * a shipment with no Zoho bill sent no vendorId -> 400;
  //   * the description was assembled here, so the two callers could drift.
  // The route resolves the vendor itself (bill -> brand name -> create) and builds the
  // description, so this sends only what the goods desk actually knows.
  const handleReportIssue = async () => {
    if (!issueModal || !shipment) return;
    setIssueSaving(true);
    setIssueError("");
    const { data, error } = await apiTry<{ id: string; issueNo: string }>(
      `/api/inbound/${id}/issues`,
      {
        method: "POST",
        json: {
          lineItemId: issueModal.lineItem.id,
          issueType,
          issueQty: issueQty || undefined,
          notes: issueNotes || undefined,
        },
      }
    );
    if (error) {
      log.error("report issue failed", { shipmentId: id, lineItemId: issueModal.lineItem.id, message: error });
      // INSIDE the modal. It used to set the page-level actionError, which rendered behind
      // the open modal — the user saw the form sit there having apparently done nothing.
      setIssueError(error);
    } else if (data) {
      setIssueNotes("");
      setIssueQty(0);
      setActionError("");
      setIssueModal(null);
      setConfirmation({
        type: "warning",
        title: "Issue Reported",
        referenceId: data.issueNo,
        items: [
          { label: "Product", value: issueModal.lineItem.productName },
          { label: "Issue Type", value: issueType },
          { label: "Shipment", value: shipment.shipmentNo },
        ],
        // Was "Sravan (Finance Head) will be notified" — nothing notifies anyone. Saying so
        // meant the reporter walked away expecting a follow-up that was never coming.
        details: "Visible on Vendor Issues",
      });
    }
    setIssueSaving(false);
  };

  // ONE bin selector per line (D2). The per-unit selectors let a line be split across bins,
  // which the server never honoured beyond the first.
  // Only for a line NO rule matched — a rule-matched line shows its bin locked instead (R34).
  const renderBinSelectors = (li: LineItem) => {
    if (bins.length === 0) {
      return (
        <div className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
          No warehouse bins configured yet. Create a bin in Warehouse Bins to assign items.
        </div>
      );
    }

    return (
      <select
        value={binSelections[li.id] || ""}
        onChange={(e) => setBinForLine(li.id, e.target.value)}
        aria-label={`Bin for ${li.productName}`}
        className="mt-2 w-full min-h-[44px] text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700"
      >
        <option value="">{li.quantity > 1 ? `Select bin for all ${li.quantity} units *` : "Select bin *"}</option>
        {bins.map((b) => (
          <option key={b.id} value={b.id}>{b.code} — {b.name}{b.location ? ` (${b.location})` : ""}</option>
        ))}
      </select>
    );
  };

  if (loading) {
    return (
      <div className="pt-2">
        <SkeletonList count={5} type="card" />
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="text-center py-20">
        <p className="text-sm text-slate-400">Shipment not found</p>
        <Link href="/inbound"><Button variant="outline" size="sm" className="mt-3">Back</Button></Link>
      </div>
    );
  }

  const deliveredCount = shipment.lineItems.filter((li) => li.isDelivered).length;
  const needsBinCount = shipment.lineItems.filter((li) => li.isDelivered && !li.binId).length;
  const statusBadge = {
    colorClass: getStatusColor(shipment.status === "PARTIALLY_DELIVERED" ? "PARTIAL" : shipment.status),
    label: shipment.status === "PARTIALLY_DELIVERED" ? "Partial" : getStatusLabel(shipment.status),
  };

  // Lines still to receive that have no bin yet — the "Choose a bin for N lines" prompt (R34).
  const linesWithoutBin = shipment.lineItems.filter((li) => !li.isDelivered && !binForLine(li.id)).length;

  return (
    <div className="space-y-4 pb-8">
      <WorkbenchHeader
        eyebrow={`Inbound · ${shipment.brand.name}`}
        title={<span className="font-mono tabular-nums">{shipment.shipmentNo}</span>}
        backHref="/inbound"
        backLabel="Back to inwards"
        badge={<Badge className={`text-xs shrink-0 ${statusBadge.colorClass}`}>{statusBadge.label}</Badge>}
        subtitle={
          <span className="tabular-nums">
            Vendor Bill: <span className="font-mono font-medium text-slate-700">{shipment.billNo}</span>
          </span>
        }
        actions={
          <SupervisorHelpButton
            moduleKey="inbound"
            recordId={shipment.id}
            recordRef={shipment.shipmentNo}
            onResolved={() => { void refreshShipment(); }}
          />
        }
      />

      {/* Action Error */}
      {actionError && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError("")} className="underline font-semibold shrink-0 cursor-pointer">
            dismiss
          </button>
        </div>
      )}

      {/* Stitch Quick Overview Strip (S031_W_Inbound) */}
      <div className="rounded-lg border border-slate-200 bg-white p-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Bill Date</p>
          <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">{formatDate(shipment.billDate)}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Expected Delivery</p>
          <p className="text-sm font-bold text-amber-700 inline-flex items-center gap-1 tabular-nums mt-0.5">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(shipment.expectedDeliveryDate)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Received Status</p>
          <p className={`text-sm font-bold tabular-nums mt-0.5 ${shipment.deliveredAt ? "text-green-700" : "text-slate-700"}`}>
            {shipment.deliveredAt ? formatDate(shipment.deliveredAt) : "Pending intake"}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Line Items</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {deliveredCount}/{shipment.totalItems} received
            </p>
            {needsBinCount > 0 && (
              <Badge variant="warning" className="text-[10px] tabular-nums">
                {needsBinCount} no bin
              </Badge>
            )}
          </div>
        </div>
        {isAdmin && (
          <div className="col-span-2 sm:col-span-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">Bill Total</p>
            <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">{formatINR(shipment.totalAmount)}</p>
          </div>
        )}
      </div>

      {/* 2-Column Stitch Workbench Split: Left (Line Items & Putaway) + Right (Approval & Governance) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-3.5 min-w-0">
          {/* Returned for correction (R25, Q17) */}
          {isReturned && (
            <div className="rounded-lg border border-orange-300 border-l-4 border-l-orange-600 bg-orange-50/70 p-3.5">
              <div className="flex items-start gap-2.5">
                <Undo2 className="h-4 w-4 text-orange-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-orange-950">Sent back for correction</p>
                  <p className="text-xs text-orange-900 mt-0.5 whitespace-pre-wrap">
                    {shipment.rejectionNote || "No reason was given."}
                  </p>
                  {canDeliver && (
                    <Button
                      type="button"
                      onClick={() => void handleResubmit()}
                      disabled={approveLoading}
                      variant="primary"
                      className="mt-2.5 w-full min-h-[44px]"
                    >
                      {approveLoading ? "Working…" : "Fixed — resubmit for approval"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* "Apply to all unmatched lines" (plan 2109, R1) */}
          {canDeliver && isApproved && (shipment.status === "IN_TRANSIT" || shipment.status === "PARTIALLY_DELIVERED") && bins.length > 0 && (
            <div className="bg-white border border-slate-200 border-l-4 border-l-blue-600 rounded-lg p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <p className="text-xs font-bold text-slate-900">Apply bin to all unmatched lines</p>
                {linesWithoutBin > 0 && (
                  <Badge variant="warning" className="text-[10px] tabular-nums">
                    {linesWithoutBin} unmatched
                  </Badge>
                )}
              </div>
              <label htmlFor="bulk-unmatched-bin" className="sr-only">
                Bin for all unmatched lines
              </label>
              <select
                id="bulk-unmatched-bin"
                aria-label="Bin for all unmatched lines"
                onChange={(e) => {
                  if (!e.target.value) return;
                  const binId = e.target.value;
                  const undelivered = shipment.lineItems.filter((li) => !li.isDelivered);
                  const unmatched = undelivered.filter((li) => !isRuleLocked(li.id));
                  const newSelections = { ...binSelections };
                  for (const li of unmatched) {
                    newSelections[li.id] = binId;
                  }
                  setBinSelections(newSelections);
                  setBulkMessage(`Applied to ${unmatched.length} · ${undelivered.length - unmatched.length} kept by rule`);
                  log.debug("bulk bin applied", {
                    shipmentId: id,
                    binId,
                    applied: unmatched.length,
                    keptByRule: undelivered.length - unmatched.length,
                  });
                  e.target.value = "";
                }}
                className="w-full min-h-[44px] text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800 focus-ring"
              >
                <option value="">Select a bin for every unmatched line…</option>
                {bins.map((b) => (
                  <option key={b.id} value={b.id}>{b.code} — {b.name}{b.location ? ` (${b.location})` : ""}</option>
                ))}
              </select>
              {bulkMessage && <p className="text-xs font-medium text-blue-700 mt-1.5 tabular-nums">{bulkMessage}</p>}
              {linesWithoutBin > 0 && (
                <p className="text-xs font-medium text-amber-800 mt-1.5 tabular-nums">
                  Choose a bin for {linesWithoutBin} line{linesWithoutBin > 1 ? "s" : ""} before receiving.
                </p>
              )}
            </div>
          )}

          {/* Line Items */}
          <section aria-labelledby="inbound-line-items-heading" className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 id="inbound-line-items-heading" className="text-sm font-bold text-slate-900">
                Line Items
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {shipment.lineItems.length} line{shipment.lineItems.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="space-y-2.5">
              {shipment.lineItems.map((li) => {
                const lineAccent = li.isDelivered
                  ? "border-l-green-600 bg-green-50/20"
                  : binForLine(li.id)
                  ? "border-l-blue-600 bg-white"
                  : "border-l-amber-500 bg-white";
                return (
                  <Card key={li.id} className={`rounded-lg border-slate-200 border-l-4 shadow-none ${lineAccent}`}>
                    <CardContent className="p-3.5">
                      <div className="flex items-start justify-between mb-1">
                        <div className="flex-1 min-w-0 mr-2">
                          <p className="text-sm sm:text-base font-semibold text-slate-900">{li.productName}</p>
                          {li.product && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              <span className="font-mono text-slate-600">{li.product.sku}</span> · {li.product.name}
                            </p>
                          )}
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            {li.product?.brand?.name && (
                              <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                {li.product.brand.name}
                              </span>
                            )}
                            {li.product?.category?.name && (
                              <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                {li.product.category.name}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {li.isDelivered && <CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden="true" />}
                          {li.isDelivered && !li.binId && <Badge variant="warning" className="text-[11px] px-1.5">No Bin</Badge>}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                        <span className="text-sm font-bold text-slate-900 tabular-nums">Qty: {li.quantity}</span>
                        {isAdmin && <span className="tabular-nums">Rate: {formatINR(li.rate)}</span>}
                        {isAdmin && <span className="font-semibold text-slate-800 tabular-nums">{formatINR(li.amount)}</span>}
                      </div>

                      {/* Current bin assignment */}
                      {li.bin && (
                        <div className="inline-flex items-center gap-1.5 mt-2 rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          <span>{li.bin.code}</span>
                          <span className="font-sans font-normal text-slate-300">— {li.bin.name}</span>
                        </div>
                      )}

                      {/* Bin selection & Receive actions */}
                      {canDeliver && isApproved && (shipment.status === "IN_TRANSIT" || shipment.status === "PARTIALLY_DELIVERED") && !li.isDelivered && (
                        <div>
                          {isRuleLocked(li.id) ? (
                            <div className="mt-2.5 flex items-center gap-2 min-h-[44px] rounded-lg border border-green-200 bg-green-50 px-2.5 py-1.5 text-xs text-green-800">
                              <Lock className="h-3.5 w-3.5 text-green-700 shrink-0" aria-hidden="true" />
                              <span className="flex-1 min-w-0 truncate">
                                <strong className="font-mono">{putawayItems[li.id].suggestedBin?.code}</strong> — {putawayItems[li.id].suggestedBin?.name}
                              </span>
                              <Badge variant="success" className="text-[11px] shrink-0">
                                Rule: {putawayItems[li.id].matchedRule?.label || "Home bin"}
                              </Badge>
                            </div>
                          ) : (
                            <>
                              {putawayItems[li.id]?.suggestedBin ? (
                                <div className="flex items-center gap-1.5 mt-2.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                                  <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                                  <span>No home bin rule matched — pre-filled with the product&apos;s current bin, {putawayItems[li.id].suggestedBin?.code}. Change it if needed.</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 mt-2.5 px-2.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-800">
                                  <Info className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                                  <span>No home bin rule matched — choose a bin</span>
                                </div>
                              )}
                              {renderBinSelectors(li)}
                            </>
                          )}
                          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setGuidedLineId(li.id)}
                              disabled={itemLoading === li.id}
                              className="w-full min-h-[44px] rounded-lg bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs font-semibold px-3 transition-colors disabled:opacity-50 cursor-pointer focus-ring"
                            >
                              {binForLine(li.id)
                                ? `Guided receive ×${li.quantity} → ${bins.find((b) => b.id === binForLine(li.id))?.code ?? putawayItems[li.id]?.suggestedBin?.code ?? "Bin"}`
                                : `Choose bin & receive ×${li.quantity}`}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleMarkItemDelivered(li)}
                              disabled={itemLoading === li.id || !binForLine(li.id)}
                              className="w-full min-h-[44px] rounded-lg bg-[#e9f6ef] text-[#11633e] text-xs font-semibold border border-[#bedfcd] hover:bg-[#d5efe1] disabled:opacity-50 cursor-pointer focus-ring"
                            >
                              {itemLoading === li.id
                                ? "Receiving…"
                                : binForLine(li.id)
                                  ? `Quick receive ×${li.quantity}`
                                  : "Choose a bin first"}
                            </button>
                          </div>
                        </div>
                      )}

                      {li.isDelivered && (
                        <div className="mt-2.5 w-full min-h-[40px] flex items-center justify-center rounded-lg bg-green-50 text-green-800 text-xs font-semibold border border-green-200 tabular-nums">
                          Received ×{li.deliveredQty ?? li.quantity} ✓
                        </div>
                      )}

                      {/* Report Issue button */}
                      {canDeliver && shipment.status !== "DELIVERED" && (
                        <button
                          type="button"
                          onClick={() => { setIssueModal({ lineItem: li }); setIssueQty(1); }}
                          className="mt-2 min-h-[36px] inline-flex items-center gap-1.5 text-xs text-[#865400] hover:text-amber-900 font-semibold cursor-pointer"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          Report Issue
                        </button>
                      )}

                      {/* Pre-booked customer */}
                      {li.preBookedCustomerName && (
                        <div className="mt-2 bg-purple-50 border border-purple-200/80 rounded-lg p-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs text-purple-900 font-semibold">Pre-booked: {li.preBookedCustomerName}</p>
                            {li.preBookedInvoiceNo && <p className="text-xs text-purple-700 font-mono">Invoice: {li.preBookedInvoiceNo}</p>}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {li.whatsAppSent && <span className="text-[11px] text-green-700 font-semibold">Sent</span>}
                            {li.preBookedCustomerPhone && (
                              <button
                                type="button"
                                aria-label={`WhatsApp ${li.preBookedCustomerName}`}
                                onClick={() => void handleWhatsApp(li)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-green-100 hover:bg-green-200 cursor-pointer"
                              >
                                <Phone className="h-4 w-4 text-green-700" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (4 cols): Approval Workflow, Unit Labels, Sign-Off Actors & Guardrails */}
        <div className="lg:col-span-4 space-y-3.5">
          {/* Approval Gate */}
          {!isApproved && !isReturned && shipment.status !== "DELIVERED" && (
            <Card className="rounded-lg border-slate-200 shadow-none bg-white">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-slate-900">Awaiting Approval</h2>
                  </div>
                  <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" aria-hidden="true" />
                </div>
                <p className="text-xs text-slate-600">
                  Anyone whose role can approve inbound must sign this off before physical putaway.
                </p>
                {canApprove && (
                  <div className="flex flex-col gap-2 pt-1">
                    <Button
                      type="button"
                      onClick={() => void handleApprove()}
                      disabled={approveLoading}
                      variant="success"
                      className="w-full min-h-[48px] rounded-lg font-semibold"
                    >
                      <ShieldCheck className="h-4 w-4 mr-2" aria-hidden="true" />
                      {approveLoading ? "Approving…" : "Approve Inward"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => { setShowReject(true); setRejectNote(""); }}
                      disabled={approveLoading}
                      className="w-full min-h-[44px] rounded-lg font-semibold text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <Undo2 className="h-4 w-4 mr-2" aria-hidden="true" />
                      Send Back / Reject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Received lines have unit labels even while other lines are still pending. */}
          {deliveredCount > 0 && (
            <Link
              href={`/units/labels?inboundShipmentId=${shipment.id}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#185ad8] bg-[#185ad8] hover:bg-[#1047b3] text-white p-3.5 min-h-[48px] transition-colors focus-ring"
            >
              <span className="text-xs font-semibold">Print unit labels for this shipment</span>
              <QrCode className="h-4 w-4 text-slate-300 shrink-0" aria-hidden="true" />
            </Link>
          )}

          {/* Governance Sign-off Actors Card */}
          <Card className="rounded-lg border-slate-200 shadow-none bg-white">
            <CardContent className="p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-500">
                Governance &amp; Sign-Off Trail
              </h2>
              <div className="space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-500 font-medium">Created by</span>
                  <div className="text-right tabular-nums">
                    <p className="font-semibold text-slate-900">{shipment.createdBy.name}</p>
                    <p className="text-[11px] text-slate-500">{formatDateTime(shipment.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-500 font-medium">Approved by</span>
                  {shipment.approvedBy ? (
                    <div className="text-right tabular-nums">
                      <p className="font-semibold text-green-700">{shipment.approvedBy.name}</p>
                      <p className="text-[11px] text-slate-500">{formatDateTime(shipment.approvedAt)}</p>
                    </div>
                  ) : (
                    <span className="text-amber-700 font-semibold">Pending</span>
                  )}
                </div>
                <div className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-500 font-medium">Received by</span>
                  {shipment.deliveredBy ? (
                    <div className="text-right tabular-nums">
                      <p className="font-semibold text-slate-900">{shipment.deliveredBy.name}</p>
                      {shipment.deliveredAt && <p className="text-[11px] text-slate-500">{formatDateTime(shipment.deliveredAt)}</p>}
                    </div>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>
                {shipment.putawayBy && (
                  <div className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                    <span className="text-slate-500 font-medium">Putaway by</span>
                    <div className="text-right tabular-nums">
                      <p className="font-semibold text-slate-900">{shipment.putawayBy.name}</p>
                      {shipment.putawayAt && <p className="text-[11px] text-slate-500">{formatDateTime(shipment.putawayAt)}</p>}
                    </div>
                  </div>
                )}
              </div>

              {shipment.notes && (
                <p className="border-t border-slate-100 pt-2.5 text-xs text-slate-600 whitespace-pre-wrap">
                  <strong className="font-semibold text-slate-800">Notes:</strong> {shipment.notes}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Delete — admin only */}
          {isAdmin && (
            <Card className="rounded-lg border-slate-200 shadow-none bg-white">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">Danger Zone</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={actionLoading}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-lg text-red-600 text-xs font-semibold border border-red-200 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {deliveredCount > 0 ? "Delete & Reverse Stock" : "Delete Shipment"}
                </button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Reject always takes a note — "sent back" with no reason is what this replaced. */}
      {showReject && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowReject(false)}>
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}>
            <h2 className="text-base font-bold text-slate-900">Send {shipment.shipmentNo} back?</h2>
            <p className="text-xs text-slate-500">
              {shipment.createdBy.name} gets your note and fixes this same shipment. Nothing is
              deleted and no stock has moved.
            </p>
            <textarea
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="What needs correcting?"
              className="w-full rounded-lg border border-slate-200 p-2.5 text-sm focus-ring"
            />
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowReject(false)} className="flex-1 min-h-[44px]">
                Keep it
              </Button>
              <Button onClick={handleReject}
                disabled={rejectNote.trim().length === 0 || approveLoading}
                className="flex-1 min-h-[44px] bg-red-600 hover:bg-red-700">
                Send back
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Success message after delivery */}
      <ActionConfirmation
        open={!!successMsg}
        onClose={() => setSuccessMsg(null)}
        type="success"
        title="Inward Completed Successfully!"
        referenceId={successMsg?.shipmentNo || ""}
        performedBy={(session?.user as { name?: string } | undefined)?.name}
        items={[
          { label: "Items Received", value: `${successMsg?.deliveredCount || 0} items` },
          { label: "Bill", value: shipment?.billNo || "" },
        ]}
        details="All items received and stock updated"
      />

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md p-5 space-y-4">
            <h3 className="text-base font-bold text-red-700">Delete Shipment?</h3>
            <p className="text-sm text-slate-600">This action cannot be undone. {deliveredCount > 0 ? "Stock entries will be reversed." : "The shipment will be permanently removed."}</p>
            <div className="flex gap-2">
              <button onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleDelete}
                className="flex-1 py-2.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700">
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Issue Report Modal */}
      {issueModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Report Issue</h3>
              <button onClick={() => setIssueModal(null)} className="text-slate-400 text-lg">&times;</button>
            </div>

            <p className="text-sm text-slate-600">{issueModal.lineItem.productName} (Qty: {issueModal.lineItem.quantity})</p>

            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Issue Type</label>
              <div className="grid grid-cols-2 gap-2">
                {(["SHORTAGE", "DAMAGE", "WRONG_ITEM", "QUALITY"] as const).map((t) => (
                  <button key={t} onClick={() => setIssueType(t)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors ${issueType === t ? "bg-red-50 border-red-300 text-red-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                    {t === "SHORTAGE" ? "Shortage" : t === "DAMAGE" ? "Damage" : t === "WRONG_ITEM" ? "Wrong Item" : "Quality"}
                  </button>
                ))}
              </div>
            </div>

            {(issueType === "SHORTAGE" || issueType === "DAMAGE") && (
              <div>
                <label className="text-xs font-medium text-slate-700 mb-1 block">
                  {issueType === "SHORTAGE" ? "Units short" : "Units damaged"}
                </label>
                <input type="number" min={1} max={issueModal.lineItem.quantity} value={issueQty}
                  onChange={(e) => setIssueQty(parseInt(e.target.value) || 0)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Notes (optional)</label>
              <textarea value={issueNotes} onChange={(e) => setIssueNotes(e.target.value)}
                placeholder="Describe the issue..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm h-20 resize-none" />
            </div>

            {/* Inside the modal, not on the page behind it. */}
            {issueError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {issueError}
              </p>
            )}

            <div className="flex gap-2">
              <button onClick={() => { setIssueModal(null); setIssueError(""); }}
                className="flex-1 min-h-[48px] rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleReportIssue} disabled={issueSaving}
                className="flex-1 min-h-[48px] rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50">
                {issueSaving ? "Reporting..." : "Report Issue"}
              </button>
            </div>
          </div>
        </div>
      )}

      {(() => {
        const guidedIdx = guidedLineId
          ? shipment.lineItems.findIndex((x) => x.id === guidedLineId && !x.isDelivered)
          : -1;
        const activeGuided = guidedIdx >= 0 ? shipment.lineItems[guidedIdx] : null;
        return (
          <InboundReceiveSheet
            open={activeGuided !== null}
            shipmentNo={shipment.shipmentNo}
            brandName={shipment.brand.name}
            lineIndex={Math.max(0, guidedIdx)}
            totalLines={shipment.lineItems.length}
            line={
              activeGuided
                ? {
                    id: activeGuided.id,
                    productName: activeGuided.productName,
                    sku: activeGuided.product?.sku ?? activeGuided.sku,
                    quantity: activeGuided.quantity,
                  }
                : null
            }
            bins={bins}
            selectedBinId={activeGuided ? binForLine(activeGuided.id) : ""}
            ruleLocked={activeGuided ? isRuleLocked(activeGuided.id) : false}
            ruleLabel={activeGuided ? putawayItems[activeGuided.id]?.matchedRule?.label : null}
            ruleBin={activeGuided ? putawayItems[activeGuided.id]?.suggestedBin ?? null : null}
            busy={activeGuided ? itemLoading === activeGuided.id : false}
            onSelectBin={(binId) => {
              if (activeGuided) setBinForLine(activeGuided.id, binId);
            }}
            onConfirmReceive={() => {
              if (!activeGuided) return;
              void handleMarkItemDelivered(activeGuided).then(() => {
                setGuidedLineId(null);
              });
            }}
            onReportIssue={() => {
              if (!activeGuided) return;
              setGuidedLineId(null);
              setIssueModal({ lineItem: activeGuided });
              setIssueQty(1);
            }}
            onClose={() => setGuidedLineId(null)}
          />
        );
      })()}

      {confirmation && (
        <ActionConfirmation
          open={!!confirmation}
          onClose={() => setConfirmation(null)}
          type={confirmation.type}
          title={confirmation.title}
          referenceId={confirmation.referenceId}
          performedBy={(session?.user as { name?: string } | undefined)?.name}
          items={confirmation.items}
          details={confirmation.details}
        />
      )}
    </div>
  );
}
