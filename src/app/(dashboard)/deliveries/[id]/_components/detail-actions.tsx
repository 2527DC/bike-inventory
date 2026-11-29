"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Truck, Package, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { usePermissions } from "@/lib/use-permissions";
import { DeliveryData, StockShortLine, isOutstationDelivery } from "./types";
import { ScheduleForm } from "./schedule-form";
import { DispatchForm } from "./dispatch-form";
import { HandoverChecklist } from "./handover-checklist";
import { ServiceInvoiceSection } from "./service-invoice-section";
import { FlagSection } from "./flag-section";
import { ApprovalSection } from "./approval-section";
import { PriorityStar } from "./priority-star";

interface DetailActionsProps {
  data: DeliveryData;
  deliveryId: string;
  /** `data.customerId` is set. Schedule and Walk-out need it; the server re-checks (plan 1609 A6). */
  customerSaved: boolean;
  templates: Record<string, string>;
  onStatusChange: (status: string, extra?: Record<string, unknown>) => Promise<void>;
  onRefetch: () => void;
  /** Floor lines a SCHEDULED change could not hold; the page shows them on the stock-hold card. */
  onStockShort: (lines: StockShortLine[]) => void;
  onError: (msg: string) => void;
  onConfirmation: (conf: {
    type: "success";
    title: string;
    referenceId: string;
    items: Array<{ label: string; value: string }>;
    details?: string;
  }) => void;
}

export function DetailActions({
  data,
  deliveryId,
  customerSaved,
  templates,
  onStatusChange,
  onRefetch,
  onStockShort,
  onError,
  onConfirmation,
}: DetailActionsProps) {
  const [showSchedule, setShowSchedule] = useState(false);
  const [showDispatch, setShowDispatch] = useState(false);
  const router = useRouter();
  // Walk-out has its own focused screen (plan 1609 A44, A45); inline handover is Delivered only.
  const [showHandover, setShowHandover] = useState<"DELIVERED" | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const isOuts = isOutstationDelivery(data);

  // Plan 1709, R19/R26a. Every one of these is COSMETIC — each route re-checks its own grant.
  // `delivery_priority` is its own module (Q21), so starring does not require `deliveries.edit`.
  const { canEdit, canApprove } = usePermissions();
  const mayStar = canEdit("delivery_priority");
  const mayApprove = canApprove("deliveries");
  const mayEditDelivery = canEdit("deliveries");

  // R26a: dispatch and ship are blocked until the outward is approved. The server refuses either
  // way; disabling the button is what stops a person pressing it and reading a refusal instead.
  const blockedByApproval = !data.approved;
  const dispatchTitle = blockedByApproval ? "Approval is needed before dispatch" : undefined;

  const handleStatusUpdate = async (status: string, extra?: Record<string, unknown>) => {
    setActionLoading(true);
    try {
      await onStatusChange(status, extra);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {/* Non-blocking accessory / charger packing reminder before handover or dispatch (Q7) */}
      {(data.status === "PENDING" || data.status === "VERIFIED" || data.status === "SCHEDULED" || data.status === "PACKED") && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Accessory Check:</strong> Verify charger, bell, stand, mudguards &amp; promised accessories are packed before dispatch/handover.
          </span>
        </div>
      )}

      {/* Flag Banner + Flag button */}
      <FlagSection
        data={data}
        deliveryId={deliveryId}
        onFlagged={onRefetch}
        onResolved={onRefetch}
      />

      {/* ★ priority (R16, R19–R21). Shown to anyone who may set it; the grant is its own module. */}
      {mayStar && (
        <PriorityStar
          deliveryId={deliveryId}
          priorityAt={data.priorityAt}
          canEdit={mayStar}
          onChanged={onRefetch}
          variant="button"
        />
      )}

      {/* Outbound approval (R25, R26a). Blocks Dispatch and Ship; a walk-out needs none. */}
      <ApprovalSection
        data={data}
        deliveryId={deliveryId}
        canApprove={mayApprove}
        canRequest={mayEditDelivery}
        onChanged={onRefetch}
      />

      {/* Prebook Info */}
      {data.status === "PREBOOKED" && (
        <Card className="mb-3 border-purple-200 bg-purple-50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-purple-600 shrink-0" />
              <div>
                <p className="text-sm font-medium text-purple-900">Prebooked</p>
                {data.expectedReadyDate && (
                  <p className="text-xs text-purple-700">
                    Expected ready: {new Date(data.expectedReadyDate).toLocaleDateString("en-IN")}
                  </p>
                )}
                {data.prebookNotes && (
                  <p className="text-xs text-purple-600 mt-0.5">{data.prebookNotes}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Schedule Form */}
      {showSchedule && (
        <ScheduleForm
          data={data}
          deliveryId={deliveryId}
          templates={templates}
          onScheduled={(stockShort) => {
            setShowSchedule(false);
            onStockShort(stockShort);
            onRefetch();
          }}
          onCancel={() => setShowSchedule(false)}
          onConfirmation={onConfirmation}
        />
      )}

      {/* Handover Checklist */}
      {showHandover && (
        <HandoverChecklist
          data={data}
          type={showHandover}
          deliveryId={deliveryId}
          onConfirmed={() => {
            setShowHandover(null);
            onRefetch();
          }}
          onCancel={() => setShowHandover(null)}
          onConfirmation={onConfirmation}
        />
      )}

      {/* Dispatch Form */}
      {showDispatch && data.status === "SCHEDULED" && isOuts && (
        <DispatchForm
          data={data}
          deliveryId={deliveryId}
          onDispatched={() => {
            setShowDispatch(false);
            onRefetch();
          }}
          onCancel={() => setShowDispatch(false)}
          onError={onError}
          onStatusChange={onStatusChange}
        />
      )}

      {/* Action Buttons */}
      {(data.status === "PENDING" || data.status === "VERIFIED") && !showSchedule && !showHandover && (
        <div className="space-y-2">
          {/* Regardless of whether a phone exists: staff can type one in the customer card (B2). */}
          {!customerSaved ? (
            <p className="text-xs text-amber-600 font-medium py-2">
              Save the customer above to schedule or walk out
            </p>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setShowSchedule(true)}
                className="flex-1 bg-blue-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium"
              >
                Schedule Delivery
              </button>
              <button
                onClick={() => {
                  if (!customerSaved) return;
                  router.push(`/deliveries/${deliveryId}/walkout`);
                }}
                className="flex-1 bg-green-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="h-4 w-4" /> Walk-out
              </button>
            </div>
          )}
        </div>
      )}

      {/* Inside Bangalore: SCHEDULED -> OUT_FOR_DELIVERY / Batch Dispatch / DELIVERED (INV-050, INV-053) */}
      {data.status === "SCHEDULED" && !isOuts && !showHandover && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <button
              onClick={() => handleStatusUpdate("OUT_FOR_DELIVERY")}
              disabled={actionLoading || blockedByApproval}
              title={dispatchTitle}
              className="flex-1 flex items-center justify-center gap-2 bg-orange-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
            >
              <Truck className="h-4 w-4" /> Out for Delivery
            </button>
            <button
              onClick={() => router.push(`/deliveries/dispatch?select=${encodeURIComponent(deliveryId)}`)}
              disabled={actionLoading}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
            >
              <Truck className="h-4 w-4" /> Batch Dispatch
            </button>
          </div>
          <button
            onClick={() => setShowHandover("DELIVERED")}
            disabled={actionLoading}
            className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" /> Mark Delivered
          </button>
        </div>
      )}

      {/* Outstation: SCHEDULED -> dispatch form */}
      {data.status === "SCHEDULED" && isOuts && !showDispatch && (
        <button
          onClick={() => setShowDispatch(true)}
          disabled={actionLoading || blockedByApproval}
          title={dispatchTitle}
          className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
        >
          <Truck className="h-4 w-4" /> Dispatch
        </button>
      )}

      {/* Outstation: SCHEDULED -> PACKED */}
      {data.status === "SCHEDULED" && isOuts && (
        <button
          onClick={() => handleStatusUpdate("PACKED")}
          disabled={actionLoading}
          className="w-full flex items-center justify-center gap-2 bg-amber-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
        >
          <Package className="h-4 w-4" /> Mark Packed
        </button>
      )}

      {/* Outstation: PACKED -> SHIPPED or rollback */}
      {data.status === "PACKED" && (
        <div className="space-y-2">
          <button
            onClick={() => {
              if (isOuts) {
                const trackingNo = prompt("Enter courier tracking number:");
                if (!trackingNo?.trim()) return;
                handleStatusUpdate("SHIPPED", { courierTrackingNo: trackingNo.trim() });
              } else {
                handleStatusUpdate("SHIPPED");
              }
            }}
            disabled={actionLoading || blockedByApproval}
            title={dispatchTitle}
            className="w-full flex items-center justify-center gap-2 bg-amber-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
          >
            <Truck className="h-4 w-4" /> Mark Shipped
          </button>
          <button
            onClick={() => handleStatusUpdate("VERIFIED")}
            disabled={actionLoading}
            className="w-full flex items-center justify-center gap-2 bg-slate-200 text-slate-700 py-2 rounded-lg text-xs font-medium disabled:opacity-50"
          >
            Cancel Pack (Return to Verified)
          </button>
        </div>
      )}

      {/* Outstation: SHIPPED -> IN_TRANSIT */}
      {data.status === "SHIPPED" && (
        <button
          onClick={() => handleStatusUpdate("IN_TRANSIT")}
          disabled={actionLoading}
          className="w-full flex items-center justify-center gap-2 bg-amber-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
        >
          <Truck className="h-4 w-4" /> Mark In Transit
        </button>
      )}

      {/* Outstation: IN_TRANSIT -> DELIVERED */}
      {data.status === "IN_TRANSIT" && !showHandover && (
        <button
          onClick={() => setShowHandover("DELIVERED")}
          disabled={actionLoading}
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" /> Mark Delivered
        </button>
      )}

      {/* OUT_FOR_DELIVERY -> DELIVERED */}
      {data.status === "OUT_FOR_DELIVERY" && !showHandover && (
        <button
          onClick={() => setShowHandover("DELIVERED")}
          disabled={actionLoading}
          className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" /> Mark Delivered
        </button>
      )}

      {/* Service Invoice Section */}
      <ServiceInvoiceSection
        data={data}
        deliveryId={deliveryId}
        onMarked={onRefetch}
      />

      {/* FLAGGED -> Resolve */}
      {data.status === "FLAGGED" && (
        <button
          onClick={() => handleStatusUpdate("PENDING")}
          disabled={actionLoading}
          className="w-full bg-[#185ad8] hover:bg-[#1047b3] text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          Resolve Flag
        </button>
      )}

      {/* PREBOOKED -> VERIFIED (cycle is now available) */}
      {data.status === "PREBOOKED" && (
        <button
          onClick={() => handleStatusUpdate("VERIFIED")}
          disabled={actionLoading}
          className="w-full bg-blue-600 text-white py-2.5 min-h-[48px] rounded-lg text-sm font-medium disabled:opacity-50"
        >
          Mark Ready (Cycle Available)
        </button>
      )}

      {/* Delivered banner */}
      {data.status === "DELIVERED" && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-3 text-center">
            <CheckCircle2 className="h-6 w-6 text-green-600 mx-auto mb-1" />
            <p className="text-sm font-medium text-green-900">Delivered</p>
            {data.deliveredAt && (
              <p className="text-xs text-green-700">
                {new Date(data.deliveredAt).toLocaleString("en-IN")}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Walk-out banner */}
      {data.status === "WALK_OUT" && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-3 text-center">
            <CheckCircle2 className="h-6 w-6 text-green-600 mx-auto mb-1" />
            <p className="text-sm font-medium text-green-900">Walk-out Complete</p>
            <p className="text-xs text-green-700">Customer took the cycle. Stock deducted.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
