"use client";

import { useState, useEffect, use, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Phone,
  CheckCircle2,
  MapPin,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Undo2,
  QrCode,
  Camera,
  RefreshCw,
  Printer,
  Download,
  ExternalLink,
  Loader2,
  Info,
} from "lucide-react";
import { getStatusColor, getStatusLabel } from "@/lib/status-colors";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkeletonList } from "@/components/ui/skeleton";
import { ActionConfirmation } from "@/components/ui/action-confirmation";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { InlineBarcodeInput } from "@/components/scanner/inline-barcode-input";
import { UnitLabelSheet } from "@/components/units/unit-label-sheet";
import { usePermissions } from "@/lib/use-permissions";
import { useWarehouses } from "@/hooks/use-sites";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { formatDateTime } from "@/lib/utils";
import { InboundReceiveSheet } from "./_components/inbound-receive-sheet";

const log = createLogger("inward:detail");

interface LineItem {
  id: string;
  productName: string;
  product: {
    id: string;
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
  isSerialized: boolean;
  serialNumbers: string[];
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

interface ShipmentUnit {
  id: string;
  unitCode: string;
  status: string;
  binId: string | null;
  bin: { id: string; code: string; name: string } | null;
  inboundLineItemId: string | null;
  productId: string;
  product: { id: string; name: string; sku: string };
  nonAssemblable: boolean;
}

interface Bin {
  id: string;
  code: string;
  name: string;
  location: string;
}

interface PutawayItemInfo {
  suggestedBin?: Bin | null;
  matchedRule?: { type: string; label: string } | null;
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
  rejectedAt: string | null;
  rejectionNote: string | null;
  resubmittedAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  zohoBillId: string | null;
  zohoBillNumber: string | null;
  zohoPushStatus: string | null;
  zohoPushProvider: string | null;
  zohoPushError: string | null;
  zohoPushedAt: string | null;
  vehiclePhotoUrl: string | null;
  brand: { name: string };
  vendor: { id: string; name: string } | null;
  createdBy: { name: string };
  deliveredBy: { name: string } | null;
  putawayBy: { name: string } | null;
  putawayAt: string | null;
  createdAt: string;
  lineItems: LineItem[];
  inventoryUnits?: ShipmentUnit[];
  preBookings: { id: string; customerName: string; customerPhone: string | null; status: string; productName: string }[];
  vendorBillId: string | null;
  vendorBill: { vendorId: string } | null;
}

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

async function compressPhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read photo file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid photo format"));
      img.onload = () => {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function InwardDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { canCreate, canEdit, canApprove, canDelete, canView } = usePermissions();
  const canIntake = canCreate("inbound");
  const canApproveInward = canApprove("inbound");
  const canDeliver = canEdit("inbound");
  const canDeleteInward = canDelete("inbound");
  const canPrintLabels = canCreate("barcode") || canView("inbound");

  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [approveLoading, setApproveLoading] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [itemLoading, setItemLoading] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [scanBanner, setScanBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [showLabelsModal, setShowLabelsModal] = useState(false);
  const [activeGuided, setActiveGuided] = useState<LineItem | null>(null);

  const [successMsg, setSuccessMsg] = useState<{ shipmentNo: string; deliveredCount: number } | null>(null);
  const [confirmation, setConfirmation] = useState<{
    type: "success" | "error" | "warning";
    title: string;
    referenceId: string;
    items?: Array<{ label: string; value: string }>;
    details?: string;
  } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [issueModal, setIssueModal] = useState<{ lineItem: LineItem } | null>(null);
  const [issueType, setIssueType] = useState("SHORTAGE");
  const [issueQty, setIssueQty] = useState(1);
  const [issueNotes, setIssueNotes] = useState("");
  const [issueSaving, setIssueSaving] = useState(false);
  const [issueError, setIssueError] = useState("");

  const [bins, setBins] = useState<Bin[]>([]);
  const [binSelections, setBinSelections] = useState<Record<string, string>>({});
  const [putawayItems, setPutawayItems] = useState<Record<string, PutawayItemInfo>>({});
  const [scanFallbackBinId, setScanFallbackBinId] = useState("");
  const { warehouses } = useWarehouses();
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
        log.error("could not load inward shipment", { shipmentId: id, message: shipRes.error });
        setActionError(shipRes.error);
      } else if (shipRes.data) {
        setShipment(shipRes.data);
      }
      if (binRes.data) {
        setBins(binRes.data);
        if (binRes.data.length > 0) setScanFallbackBinId((prev) => prev || binRes.data![0].id);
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
          if (it.suggestedBin?.id) initialBins[it.id] = it.suggestedBin.id;
        }
        setPutawayItems(suggestionsMap);
        setBinSelections((prev) => ({ ...initialBins, ...prev }));
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const refreshShipment = async () => {
    const { data, error } = await apiTry<Shipment>(`/api/inbound/${id}`);
    if (error) {
      setActionError(error);
    } else if (data) {
      setShipment(data);
    }
  };

  const isRuleLocked = (lineItemId: string) =>
    Boolean(putawayItems[lineItemId]?.ruleLocked && putawayItems[lineItemId]?.suggestedBin?.id);

  const binForLine = (lineItemId: string): string =>
    isRuleLocked(lineItemId)
      ? putawayItems[lineItemId].suggestedBin?.id ?? ""
      : binSelections[lineItemId] || scanFallbackBinId || "";

  const setBinForLine = (lineItemId: string, binId: string) => {
    setBinSelections((prev) => ({ ...prev, [lineItemId]: binId }));
  };

  const isApproved = !!shipment?.approvedAt;
  const isReturned = !isApproved && !!shipment?.rejectedAt;

  const units = useMemo(() => shipment?.inventoryUnits ?? [], [shipment]);
  const scannedUnitsCount = units.filter((u) => u.status !== "EXPECTED").length;
  const expectedUnitsCount = units.length;

  const handleApprove = async () => {
    setApproveLoading(true);
    const { data, error } = await apiTry<{ message?: string }>(`/api/inbound/${id}/approve`, {
      method: "POST",
      json: {},
    });
    setApproveLoading(false);
    if (!data) {
      setActionError(error || "Approval failed");
      return;
    }
    setActionError("");
    await refreshShipment();
  };

  const handleReject = async () => {
    setApproveLoading(true);
    const { data, error } = await apiTry<{ message?: string }>(`/api/inbound/${id}/reject`, {
      method: "POST",
      json: { rejectionNote: rejectNote.trim() },
    });
    setApproveLoading(false);
    if (!data) {
      setActionError(error || "Could not send back");
      return;
    }
    setActionError("");
    setShowReject(false);
    setRejectNote("");
    await refreshShipment();
  };

  const handleResubmit = async () => {
    setApproveLoading(true);
    const { data, error } = await apiTry<{ message?: string }>(`/api/inbound/${id}/resubmit`, {
      method: "POST",
      json: {},
    });
    setApproveLoading(false);
    if (!data) {
      setActionError(error || "Could not resubmit");
      return;
    }
    setActionError("");
    await refreshShipment();
  };

  const handleRetryZohoPush = async () => {
    setPushBusy(true);
    const { data, error } = await apiTry<{ pushResult?: { ok: boolean; error?: string | null } }>(
      `/api/inbound/${id}/push-zoho`,
      { method: "POST", json: {} }
    );
    setPushBusy(false);
    if (error) {
      setActionError(error);
    } else if (data?.pushResult && !data.pushResult.ok && data.pushResult.error) {
      setActionError(data.pushResult.error);
    } else {
      setActionError("");
    }
    await refreshShipment();
  };

  const handleUploadTruckPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await compressPhotoToDataUrl(file);
      const { error } = await apiTry(`/api/inbound/${id}`, {
        method: "PUT",
        json: { vehiclePhotoUrl: dataUrl },
      });
      if (error) setActionError(error);
      else await refreshShipment();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save truck photo");
    } finally {
      setPhotoBusy(false);
      e.target.value = "";
    }
  };

  const handleScanSerial = async (rawCode: string): Promise<boolean> => {
    const code = rawCode.trim();
    if (!code || !shipment) return false;
    setScanBusy(true);
    setScanBanner(null);

    const matchedUnit = units.find((u) => u.unitCode.toUpperCase() === code.toUpperCase());
    const targetLineId = matchedUnit?.inboundLineItemId ?? null;
    const resolvedBinId = targetLineId ? binForLine(targetLineId) : scanFallbackBinId || bins[0]?.id || "";

    if (!resolvedBinId) {
      setScanBusy(false);
      setScanBanner({ type: "error", text: "Choose a destination bin before scanning." });
      return false;
    }

    const { data, error } = await apiTry<{
      scanned?: boolean;
      alreadyScanned?: boolean;
      unitCode?: string;
      binCode?: string;
      shipmentDelivered?: boolean;
    }>(`/api/inbound/${id}`, {
      method: "PUT",
      json: { scanSerialCode: code, binId: resolvedBinId },
      timeoutMs: 30_000,
    });

    setScanBusy(false);

    if (error || !data) {
      setScanBanner({ type: "error", text: error || "Scan failed" });
      return false;
    }

    if (data.alreadyScanned) {
      setScanBanner({
        type: "success",
        text: `${data.unitCode || code} was already scanned${data.binCode ? ` (${data.binCode})` : ""}.`,
      });
    } else {
      setScanBanner({
        type: "success",
        text: `${data.unitCode || code} → ${data.binCode || "Bin"} ✓`,
      });
    }

    await refreshShipment();
    if (data.shipmentDelivered) {
      setSuccessMsg({ shipmentNo: shipment.shipmentNo, deliveredCount: shipment.lineItems.length });
    }
    return true;
  };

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
      setActionError("Warehouses are still loading — try again in a moment.");
      return;
    }
    setItemLoading(li.id);
    const { data, error } = await apiTry<{ updated: boolean; alreadyReceived: boolean; shipmentDelivered: boolean }>(
      `/api/inbound/${id}`,
      {
        method: "PUT",
        json: { lineItemId: li.id, deliveredQty: li.quantity, warehouseId: receiveLocation, binId },
        timeoutMs: 30_000,
      }
    );
    if (error) {
      setActionError(error);
    } else {
      setActionError("");
      await refreshShipment();
      if (data?.shipmentDelivered) {
        setSuccessMsg({ shipmentNo: shipment?.shipmentNo || "", deliveredCount: shipment?.lineItems.length || 0 });
      }
    }
    setItemLoading(null);
  };

  const handleWhatsApp = async (li: LineItem) => {
    if (!li.preBookedCustomerPhone) return;
    const phone = li.preBookedCustomerPhone.replace(/\D/g, "").slice(-10);
    const expectedDate = shipment ? formatDate(shipment.expectedDeliveryDate) : "soon";
    const message = `Hello ${li.preBookedCustomerName}, great news! Your ${li.productName} has been booked for arrival at our store (expected ${expectedDate}). We will notify you once ready. - Bharath Cycle Hub`;
    window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(message)}`, "_blank");
    await apiTry<{ updated: boolean }>(`/api/inbound/${id}`, {
      method: "PUT",
      json: { lineItemId: li.id, whatsAppSent: true },
    });
  };

  const handleDelete = async () => {
    setShowDeleteConfirm(false);
    setActionLoading(true);
    const { data, error } = await apiTry<{ deleted: boolean }>(`/api/inbound/${id}`, { method: "DELETE" });
    setActionLoading(false);
    if (data) {
      router.push("/inbound");
    } else {
      setConfirmation({
        type: "error",
        title: "Cannot Delete",
        referenceId: shipment?.shipmentNo || "",
        details: error || "Cannot delete shipment",
      });
    }
  };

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
      setIssueError(error);
    } else if (data) {
      setIssueNotes("");
      setIssueQty(1);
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
        details: "Visible on Vendor Issues",
      });
    }
    setIssueSaving(false);
  };

  if (loading) return <SkeletonList count={4} type="card" />;

  if (!shipment) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-slate-700">{actionError || "Inward shipment not found"}</p>
        <Link href="/inbound" className="text-xs font-semibold text-[#185ad8] hover:underline">
          ← Back to 1 Inward
        </Link>
      </div>
    );
  }

  const statusBadge = {
    colorClass: getStatusColor(shipment.status),
    label: shipment.status === "PARTIALLY_DELIVERED" ? "Partial" : getStatusLabel(shipment.status),
  };

  const pushOk = shipment.zohoPushStatus === "PUSHED" || Boolean(shipment.zohoBillId);
  const pushFailed = shipment.zohoPushStatus === "FAILED" || shipment.zohoPushStatus === "NOT_CONNECTED";
  const vendorDisplay = shipment.vendor?.name || shipment.brand.name;

  // Tailored access role header message
  const accessCaption = !isApproved && canApproveInward
    ? "Approver Mode — verify bill details & serials below before approving."
    : canDeliver && isApproved && shipment.status !== "DELIVERED"
      ? "Dock Arrival Mode — print/download labels, snap truck photo, and scan {CAT}-{SKU}-{N} stickers into bins."
      : canIntake && !canDeliver
        ? "Manager Intake Mode — track Zoho bill push & pre-arrival label readiness."
        : "Inspection View";

  return (
    <div className="space-y-3.5 pb-16">
      <WorkbenchHeader
        backHref="/inbound"
        backLabel="Back to 1 Inward"
        eyebrow={`1 Inward · ${vendorDisplay}`}
        title={`${shipment.shipmentNo} · Bill #${shipment.billNo}`}
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge className={`text-xs shrink-0 ${statusBadge.colorClass}`}>{statusBadge.label}</Badge>
            {expectedUnitsCount > 0 && (
              <Badge className="text-xs shrink-0 bg-blue-50 text-[#185ad8] border border-blue-200 tabular-nums">
                {scannedUnitsCount} / {expectedUnitsCount} Scanned
              </Badge>
            )}
          </div>
        }
        actions={
          expectedUnitsCount > 0 && canPrintLabels ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowLabelsModal(true)}
                className="min-h-[40px] gap-1.5 text-xs font-semibold"
              >
                <Printer className="h-3.5 w-3.5 text-[#185ad8]" />
                Print / Download Labels ({expectedUnitsCount})
              </Button>
            </div>
          ) : undefined
        }
      />

      {/* Contextual Access Mode Strip */}
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 flex items-center justify-between gap-2 flex-wrap">
        <span className="font-medium">{accessCaption}</span>
        <span className="font-mono text-slate-800 font-semibold tabular-nums">
          Total: {formatINR(shipment.totalAmount)} · Bill Date: {formatDate(shipment.billDate)}
        </span>
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Sent Back / Reject Resubmit Banner (Creator / Manager) */}
      {isReturned && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-red-900">Sent Back for Correction</p>
              <p className="text-xs text-red-700 mt-0.5">{shipment.rejectionNote || "Fix the invoice details and resubmit."}</p>
            </div>
            {canIntake && (
              <Button
                type="button"
                size="sm"
                onClick={() => void handleResubmit()}
                disabled={approveLoading}
                className="min-h-[38px] bg-red-700 hover:bg-red-800 text-white text-xs font-semibold shrink-0"
              >
                {approveLoading ? "Working…" : "Fixed — Resubmit"}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Supervisor Approval Gate Card (Prominent at Top when Not Approved) */}
      {!isApproved && !isReturned && shipment.status !== "DELIVERED" && (
        <Card className="rounded-xl border-amber-300 bg-amber-50/70 shadow-none">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-700" />
                <h2 className="text-sm font-bold text-slate-900">Approval Required Before Arrival Stock Entry</h2>
              </div>
              <p className="text-xs text-slate-700">
                Entered by <strong>{shipment.createdBy.name}</strong>. Barcode stickers can be printed/downloaded now, while physical stock scanning unlocks right after Supervisor Approval.
              </p>
            </div>
            {canApproveInward && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  onClick={() => void handleApprove()}
                  disabled={approveLoading}
                  variant="success"
                  className="min-h-[44px] px-4 rounded-lg text-xs font-semibold"
                >
                  <ShieldCheck className="h-4 w-4 mr-1.5" />
                  {approveLoading ? "Approving…" : "Approve Inward ✓"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowReject(true);
                    setRejectNote("");
                  }}
                  disabled={approveLoading}
                  className="min-h-[44px] px-3.5 rounded-lg text-xs font-semibold text-red-700 border-red-200 bg-white hover:bg-red-50"
                >
                  <Undo2 className="h-3.5 w-3.5 mr-1.5" />
                  Send Back
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Main 12-Col Workbench Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT 8 COLS: Labels Ready, Arrival Scan Bar, Line Items + Serial Checklists */}
        <div className="lg:col-span-8 space-y-3.5">
          {/* 1) Pre-Arrival Labels Card (Available BEFORE & DURING truck arrival) */}
          {expectedUnitsCount > 0 && canPrintLabels && (
            <Card className="rounded-xl border-[#185ad8]/40 bg-white shadow-none">
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <QrCode className="h-4 w-4 text-[#185ad8]" />
                      <h2 className="text-sm font-bold text-slate-900">
                        Arrival Sticker Labels Ready ({expectedUnitsCount} Cycle{expectedUnitsCount === 1 ? "" : "s"})
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Zoho serials only (`{units[0]?.unitCode}`…) — print or download PDF before/when the truck arrives.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setShowLabelsModal(true)}
                      className="min-h-[42px] gap-1.5 bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs font-semibold"
                    >
                      <Printer className="h-4 w-4" /> Print / Download PDF
                    </Button>
                    <Link
                      href={`/units/labels?inboundShipmentId=${shipment.id}`}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5 text-[#185ad8]" />
                      Full Sheet
                    </Link>
                  </div>
                </div>

                {/* Preview first 6 serial pills */}
                <div className="flex flex-wrap gap-1.5">
                  {units.slice(0, 8).map((u) => (
                    <span
                      key={u.id}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] font-semibold ${
                        u.status === "EXPECTED"
                          ? "border-slate-200 bg-slate-50 text-slate-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {u.unitCode}
                      {u.status !== "EXPECTED" && <CheckCircle2 className="h-3 w-3 text-emerald-600" />}
                    </span>
                  ))}
                  {units.length > 8 && (
                    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-500">
                      +{units.length - 8} more
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 2) Physical Arrival Barcode Scanner Bar (Receiver / Approved only) */}
          {canDeliver && isApproved && shipment.status !== "DELIVERED" && expectedUnitsCount > 0 && (
            <Card className="rounded-xl border-slate-200 bg-white shadow-none">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs font-bold uppercase tracking-[0.04em] text-slate-700">
                    Scan Arrival Barcode Sticker
                  </label>
                  {bins.length > 0 && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-slate-500">Default Unmatched Bin:</span>
                      <select
                        value={scanFallbackBinId}
                        onChange={(e) => setScanFallbackBinId(e.target.value)}
                        className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs font-mono text-slate-800"
                      >
                        {bins.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.code} — {b.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <InlineBarcodeInput
                  placeholder={`Scan sticker e.g. ${units.find((u) => u.status === "EXPECTED")?.unitCode || "C20-2282-1"}`}
                  buttonLabel="Scan In"
                  loading={scanBusy}
                  feedback={scanBanner?.type ?? null}
                  onScan={handleScanSerial}
                />

                {scanBanner && (
                  <div
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                      scanBanner.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {scanBanner.text}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 3) Line Items & Serialized Unit Checklists */}
          <section aria-labelledby="inward-lines-heading" className="space-y-2.5">
            <h2 id="inward-lines-heading" className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600 px-0.5">
              Line Items ({shipment.lineItems.length})
            </h2>

            {shipment.lineItems.map((li) => {
              const info = putawayItems[li.id];
              const locked = isRuleLocked(li.id);
              const lineUnits = units.filter(
                (u) => u.inboundLineItemId === li.id || (!u.inboundLineItemId && u.productId === li.product?.id)
              );
              const lineScanned = lineUnits.filter((u) => u.status !== "EXPECTED").length;
              const isSerializedCycle = li.isSerialized || lineUnits.length > 0;
              const chosenBinId = binForLine(li.id);

              return (
                <Card key={li.id} className="rounded-xl border-slate-200 shadow-none bg-white">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">{li.productName}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs">
                          <span className="font-mono text-slate-500">{li.sku || li.product?.sku || "No SKU"}</span>
                          <span className="text-slate-300">·</span>
                          <span className="font-semibold text-slate-800">Qty: {li.quantity}</span>
                          {isSerializedCycle ? (
                            <Badge className="bg-blue-50 text-[#185ad8] border border-blue-200 text-[10px]">
                              Cycles · {lineScanned}/{lineUnits.length || li.quantity} Scanned
                            </Badge>
                          ) : (
                            <Badge className="bg-slate-100 text-slate-600 text-[10px]">
                              Spares / Qty Only (No Sticker)
                            </Badge>
                          )}
                        </div>
                      </div>

                      {li.isDelivered ? (
                        <Badge variant="success" className="shrink-0 text-[11px]">
                          Received ×{li.deliveredQty ?? li.quantity} ✓
                        </Badge>
                      ) : canDeliver && isApproved ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIssueModal({ lineItem: li });
                            setIssueType("SHORTAGE");
                            setIssueQty(1);
                            setIssueNotes("");
                            setIssueError("");
                          }}
                          className="shrink-0 text-[11px] font-semibold text-amber-700 hover:text-amber-900 underline"
                        >
                          Report Shortage/Damage
                        </button>
                      ) : null}
                    </div>

                    {/* Home Bin Rule / Picker */}
                    {!li.isDelivered && (
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
                        {locked && info?.suggestedBin ? (
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                              <Lock className="h-3.5 w-3.5 text-[#185ad8]" />
                              Home Bin Locked: <strong className="font-mono">{info.suggestedBin.code}</strong> ({info.suggestedBin.name})
                            </span>
                            <span className="text-[11px] text-slate-500">Rule: {info.matchedRule?.label || "Home bin"}</span>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
                            <span className="inline-flex items-center gap-1 text-slate-600">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              {info?.suggestedBin ? `Suggested Bin: ${info.suggestedBin.code}` : "Destination Bin"}
                            </span>
                            {canDeliver && isApproved && (
                              <select
                                aria-label={`Bin for ${li.productName}`}
                                value={chosenBinId}
                                onChange={(e) => setBinForLine(li.id, e.target.value)}
                                className="min-h-[38px] rounded-md border border-slate-300 bg-white px-2.5 text-xs font-mono text-slate-900"
                              >
                                <option value="">Select destination bin *</option>
                                {bins.map((b) => (
                                  <option key={b.id} value={b.id}>
                                    {b.code} — {b.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Unit-by-unit Zoho serial checklist for Cycles */}
                    {lineUnits.length > 0 && (
                      <div className="space-y-1.5">
                        {lineUnits.map((u) => {
                          const scanned = u.status !== "EXPECTED";
                          return (
                            <div
                              key={u.id}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                                scanned
                                  ? "border-emerald-200 bg-emerald-50/70"
                                  : "border-slate-200 bg-white"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <QrCode className={`h-4 w-4 shrink-0 ${scanned ? "text-emerald-600" : "text-slate-400"}`} />
                                <span className="font-mono font-bold text-slate-900 truncate">{u.unitCode}</span>
                              </div>
                              {scanned ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shrink-0">
                                  Scanned → {u.bin?.code || li.bin?.code || "Binned"} ✓
                                </span>
                              ) : canDeliver && isApproved ? (
                                <button
                                  type="button"
                                  disabled={scanBusy}
                                  onClick={() => void handleScanSerial(u.unitCode)}
                                  className="min-h-[34px] rounded-md border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-800 hover:border-[#185ad8] hover:text-[#185ad8] shrink-0"
                                >
                                  Mark Scanned
                                </button>
                              ) : (
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 shrink-0">
                                  Expected
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Line Action Button (for Spares qty-only OR guided receive of remaining cycle line) */}
                    {canDeliver && isApproved && !li.isDelivered && (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        {isSerializedCycle ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={itemLoading === li.id || !chosenBinId}
                            onClick={() => setActiveGuided(li)}
                            className="min-h-[40px] text-xs font-semibold"
                          >
                            Batch Receive Remaining ({li.quantity - lineScanned}) →
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            disabled={itemLoading === li.id || !chosenBinId}
                            onClick={() => void handleMarkItemDelivered(li)}
                            className="min-h-[40px] bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs font-semibold"
                          >
                            {itemLoading === li.id ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> Receiving…
                              </>
                            ) : (
                              `Receive Qty ×${li.quantity} →`
                            )}
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Pre-booked customer alert inside line item */}
                    {li.preBookedCustomerName && (
                      <div className="rounded-lg border border-blue-200 bg-blue-50/80 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                        <span className="text-blue-950 font-medium">
                          Pre-Booked: <strong>{li.preBookedCustomerName}</strong>{" "}
                          {li.preBookedCustomerPhone ? `(${li.preBookedCustomerPhone})` : ""}
                        </span>
                        {li.preBookedCustomerPhone && (
                          <button
                            type="button"
                            onClick={() => void handleWhatsApp(li)}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white shrink-0"
                          >
                            <Phone className="h-3 w-3" /> WhatsApp
                          </button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </section>
        </div>

        {/* RIGHT 4 COLS: Zoho Push Verification, Arrival Photo & Audit Trail */}
        <div className="lg:col-span-4 space-y-3.5">
          {/* Zoho Push Verification Card */}
          <Card className="rounded-xl border-slate-200 shadow-none bg-white">
            <CardContent className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">
                  Zoho Inventory / Zakya Push
                </h2>
                {pushOk ? (
                  <Badge variant="success" className="text-[11px]">Pushed Cleanly ✓</Badge>
                ) : pushFailed ? (
                  <Badge variant="danger" className="text-[11px]">Push Failed !</Badge>
                ) : (
                  <Badge className="bg-slate-100 text-slate-700 text-[11px]">
                    {shipment.zohoPushStatus || "Pending"}
                  </Badge>
                )}
              </div>

              {pushOk ? (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-900 space-y-0.5">
                  <p className="font-semibold">
                    Bill {shipment.zohoBillNumber || shipment.billNo} synced ({shipment.zohoPushProvider || "ZOHO"})
                  </p>
                  {shipment.zohoPushedAt && (
                    <p className="text-[11px] text-emerald-700">Pushed at {formatDateTime(shipment.zohoPushedAt)}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900 flex items-start gap-2">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                    <span>
                      {shipment.zohoPushError ||
                        "Not pushed to Zoho yet. Click Push / Retry once Zoho Inventory / Zakya is connected."}
                    </span>
                  </div>
                  {canIntake && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={pushBusy}
                      onClick={() => void handleRetryZohoPush()}
                      className="w-full min-h-[40px] bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs font-semibold"
                    >
                      {pushBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
                      {pushFailed ? "Retry Zoho Bill + Serials Push" : "Push Bill + Serials to Zoho"}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Truck / Delivery Arrival Photo Proof Card */}
          <Card className="rounded-xl border-slate-200 shadow-none bg-white">
            <CardContent className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">
                  Arrival Proof &amp; Truck Photo
                </h2>
                {shipment.vehiclePhotoUrl && (
                  <Badge variant="success" className="text-[10px]">Uploaded ✓</Badge>
                )}
              </div>

              {shipment.vehiclePhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- compressed base64 data URI uploaded at dock
                <img
                  src={shipment.vehiclePhotoUrl}
                  alt="Inward delivery truck proof"
                  className="w-full h-36 object-cover rounded-lg border border-slate-200"
                />
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-5 text-center text-xs text-slate-500">
                  No truck / unpacking photo uploaded yet
                </div>
              )}

              {canDeliver && (
                <label className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer">
                  <Camera className="h-3.5 w-3.5 text-[#185ad8]" />
                  {photoBusy ? "Uploading Photo…" : shipment.vehiclePhotoUrl ? "Retake Truck Photo" : "Upload Truck / Lot Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => void handleUploadTruckPhoto(e)}
                    disabled={photoBusy}
                    className="sr-only"
                  />
                </label>
              )}
            </CardContent>
          </Card>

          {/* Governance & Sign-Off Trail */}
          <Card className="rounded-xl border-slate-200 shadow-none bg-white">
            <CardContent className="p-4 space-y-2.5 text-xs">
              <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">
                Governance &amp; Sign-Off Trail
              </h2>
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-500 font-medium">Entered by</span>
                  <div className="text-right tabular-nums">
                    <p className="font-semibold text-slate-900">{shipment.createdBy.name}</p>
                    <p className="text-[11px] text-slate-500">{formatDateTime(shipment.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-500 font-medium">Approved by</span>
                  {shipment.approvedBy ? (
                    <div className="text-right tabular-nums">
                      <p className="font-semibold text-emerald-700">{shipment.approvedBy.name}</p>
                      <p className="text-[11px] text-slate-500">{shipment.approvedAt ? formatDateTime(shipment.approvedAt) : ""}</p>
                    </div>
                  ) : (
                    <span className="text-amber-700 font-semibold">Pending</span>
                  )}
                </div>
                {shipment.deliveredBy && (
                  <div className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2.5">
                    <span className="text-slate-500 font-medium">Completed by</span>
                    <div className="text-right tabular-nums">
                      <p className="font-semibold text-slate-900">{shipment.deliveredBy.name}</p>
                      {shipment.deliveredAt && <p className="text-[11px] text-slate-500">{formatDateTime(shipment.deliveredAt)}</p>}
                    </div>
                  </div>
                )}
              </div>

              {shipment.billPdfUrl && (
                <a
                  href={shipment.billPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#185ad8] hover:underline pt-1"
                >
                  Open Vendor Invoice PDF <ExternalLink className="h-3 w-3" />
                </a>
              )}

              {canDeleteInward && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={actionLoading}
                  className="mt-2 w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Inward Shipment
                </button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modals */}
      {showLabelsModal && (
        <UnitLabelSheet
          inboundShipmentId={shipment.id}
          heading={`${shipment.shipmentNo} · ${vendorDisplay}`}
          onClose={() => setShowLabelsModal(false)}
        />
      )}

      {showReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 space-y-3 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Send Back Inward Shipment</h3>
            <p className="text-xs text-slate-600">Tell the manager what needs to be fixed on bill {shipment.billNo}:</p>
            <textarea
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              rows={3}
              placeholder="e.g. Wrong bill date or missing SKU…"
              className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowReject(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={rejectNote.trim().length === 0 || approveLoading}
                onClick={() => void handleReject()}
              >
                {approveLoading ? "Sending…" : "Send Back"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {issueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 space-y-3 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Report Shortage / Damage</h3>
            <p className="text-xs font-medium text-slate-700">{issueModal.lineItem.productName}</p>
            {issueError && <p className="text-xs text-red-700">{issueError}</p>}
            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Issue Type</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 text-xs"
              >
                <option value="SHORTAGE">Shortage (Units missing)</option>
                <option value="DAMAGE">Damage in Transit</option>
                <option value="WRONG_ITEM">Wrong Item Sent</option>
                <option value="QUALITY">Quality Issue</option>
              </select>
            </div>
            {(issueType === "SHORTAGE" || issueType === "DAMAGE") && (
              <div>
                <label className="text-xs font-medium text-slate-700 mb-1 block">
                  {issueType === "SHORTAGE" ? "Units short" : "Units damaged"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={issueModal.lineItem.quantity}
                  value={issueQty}
                  onChange={(e) => setIssueQty(Math.max(1, parseInt(e.target.value || "1", 10)))}
                  className="w-full h-10 rounded-lg border border-slate-300 px-3 text-xs font-mono"
                />
              </div>
            )}
            <div>
              <label className="text-xs font-medium text-slate-700 mb-1 block">Notes (optional)</label>
              <textarea
                value={issueNotes}
                onChange={(e) => setIssueNotes(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIssueModal(null)}>
                Cancel
              </Button>
              <Button type="button" size="sm" disabled={issueSaving} onClick={() => void handleReportIssue()}>
                {issueSaving ? "Submitting…" : "Submit Issue"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 space-y-3 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Delete Inward Shipment?</h3>
            <p className="text-xs text-slate-600">
              This will delete {shipment.shipmentNo} and remove its pre-generated/received stock (only allowed if no units were sold or transferred).
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </Button>
              <Button type="button" variant="destructive" size="sm" onClick={() => void handleDelete()}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeGuided && (
        <InboundReceiveSheet
          open={Boolean(activeGuided)}
          shipmentNo={shipment.shipmentNo}
          brandName={vendorDisplay}
          lineIndex={shipment.lineItems.findIndex((x) => x.id === activeGuided.id) + 1}
          totalLines={shipment.lineItems.length}
          line={activeGuided}
          bins={bins}
          selectedBinId={binForLine(activeGuided.id)}
          onSelectBin={(binId) => setBinForLine(activeGuided.id, binId)}
          ruleLocked={isRuleLocked(activeGuided.id)}
          ruleLabel={putawayItems[activeGuided.id]?.matchedRule?.label ?? null}
          ruleBin={putawayItems[activeGuided.id]?.suggestedBin ?? null}
          busy={itemLoading === activeGuided.id}
          onConfirmReceive={() => {
            const target = activeGuided;
            setActiveGuided(null);
            if (target) void handleMarkItemDelivered(target);
          }}
          onReportIssue={() => {
            const target = activeGuided;
            setActiveGuided(null);
            if (target) {
              setIssueModal({ lineItem: target });
              setIssueType("SHORTAGE");
              setIssueQty(1);
              setIssueNotes("");
              setIssueError("");
            }
          }}
          onClose={() => setActiveGuided(null)}
        />
      )}

      {successMsg && (
        <ActionConfirmation
          open={true}
          type="success"
          title="Inward Shipment Completed"
          referenceId={successMsg.shipmentNo}
          items={[
            { label: "Lines Received", value: `${successMsg.deliveredCount} items` },
            { label: "Bill", value: shipment.billNo },
          ]}
          details="All items received, binned, and stock updated."
          onClose={() => setSuccessMsg(null)}
        />
      )}

      {confirmation && (
        <ActionConfirmation
          open={true}
          type={confirmation.type}
          title={confirmation.title}
          referenceId={confirmation.referenceId}
          items={confirmation.items}
          details={confirmation.details}
          onClose={() => setConfirmation(null)}
        />
      )}
    </div>
  );
}
