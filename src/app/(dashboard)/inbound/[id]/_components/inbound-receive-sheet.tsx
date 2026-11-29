"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronsRight,
  Info,
  Loader2,
  Lock,
  Package,
  X,
} from "lucide-react";

interface BinOption {
  id: string;
  code: string;
  name: string;
  location: string;
}

interface ReceiveLineTarget {
  id: string;
  productName: string;
  sku: string | null;
  quantity: number;
}

/**
 * Guided Rider-style Inbound Line Receiving Modal / Sheet (`simple_receive_a_line` Stitch design).
 * Enforces existing BCH Ops operational rules:
 * - Full billed line quantity is received (`Full Line Inbound`); shortages are logged separately via `Report issue`.
 * - Confirmation is blocked until a valid destination bin is chosen (or locked by a home-bin rule).
 * - Offers BOTH the labeled "Slide to receive N units" drag slider AND an accessible "Confirm receipt" button.
 */
export function InboundReceiveSheet({
  open,
  shipmentNo,
  brandName,
  lineIndex,
  totalLines,
  line,
  bins,
  selectedBinId,
  ruleLocked,
  ruleLabel,
  ruleBin,
  busy,
  onSelectBin,
  onConfirmReceive,
  onReportIssue,
  onClose,
}: {
  open: boolean;
  shipmentNo: string;
  brandName: string;
  lineIndex: number;
  totalLines: number;
  line: ReceiveLineTarget | null;
  bins: BinOption[];
  selectedBinId: string;
  ruleLocked: boolean;
  ruleLabel?: string | null;
  ruleBin?: BinOption | null;
  busy: boolean;
  onSelectBin: (binId: string) => void;
  onConfirmReceive: () => void;
  onReportIssue: () => void;
  onClose: () => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [slideX, setSlideX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);

  useEffect(() => {
    setSlideX(0);
    setDragging(false);
  }, [open, line?.id, selectedBinId]);

  if (!open || !line) return null;

  const effectiveBin = ruleLocked
    ? ruleBin ?? bins.find((b) => b.id === selectedBinId) ?? null
    : bins.find((b) => b.id === selectedBinId) ?? null;

  const canConfirm = Boolean(effectiveBin?.id) && !busy;

  function maxSlidePx() {
    const trackW = trackRef.current?.offsetWidth ?? 0;
    const thumbW = thumbRef.current?.offsetWidth ?? 50;
    return Math.max(0, trackW - thumbW - 8);
  }

  function handlePointerDown(clientX: number) {
    if (!canConfirm) return;
    startXRef.current = clientX;
    setDragging(true);
  }

  function handlePointerMove(clientX: number) {
    if (!dragging || !canConfirm) return;
    const max = maxSlidePx();
    if (max <= 0) return;
    const next = Math.max(0, Math.min(clientX - startXRef.current, max));
    setSlideX(next);
    if (next >= max * 0.85) {
      setDragging(false);
      setSlideX(max);
      onConfirmReceive();
    }
  }

  function handlePointerEnd() {
    if (!dragging) return;
    setDragging(false);
    setSlideX(0);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Receive ${line.productName}`}
      onMouseMove={(e) => handlePointerMove(e.clientX)}
      onMouseUp={handlePointerEnd}
      onTouchMove={(e) => handlePointerMove(e.touches[0].clientX)}
      onTouchEnd={handlePointerEnd}
      onTouchCancel={handlePointerEnd}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-slate-50 border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
      >
        {/* Top Bar */}
        <div className="bg-white px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
              {shipmentNo}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700 tabular-nums">
              Line {lineIndex + 1} of {totalLines}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              Approved
            </span>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label="Close receive sheet"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Step Content */}
        <div className="p-4 space-y-3 overflow-y-auto">
          {/* 3-Step Linear Progress Breadcrumb */}
          <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 font-medium">
              <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-900 text-[11px] font-bold flex items-center justify-center">
                1
              </span>
              <span>Check item</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-slate-300" aria-hidden="true" />
            <div
              className={`flex items-center gap-1.5 ${
                !effectiveBin ? "text-blue-700 font-bold" : "text-slate-700 font-medium"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                  !effectiveBin ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-900"
                }`}
              >
                2
              </span>
              <span>Choose bin</span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-slate-300" aria-hidden="true" />
            <div
              className={`flex items-center gap-1.5 ${
                effectiveBin ? "text-emerald-700 font-bold" : "text-slate-400 font-medium"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                  effectiveBin ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-400"
                }`}
              >
                3
              </span>
              <span>Confirm</span>
            </div>
          </div>

          {/* Step 1: Primary Inbound Item Card */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {line.sku && (
                  <span className="inline-block px-2 py-0.5 rounded bg-slate-100 font-mono text-xs text-slate-600 mb-1 tabular-nums">
                    SKU: {line.sku}
                  </span>
                )}
                <h2 className="text-base font-bold text-slate-900 leading-snug break-words">
                  {line.productName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Supplier: <strong className="font-semibold text-slate-800">{brandName}</strong>
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                <Package className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 flex items-center justify-between gap-2 tabular-nums">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Quantity on bill
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {line.quantity}{" "}
                  <span className="text-sm font-semibold text-slate-500">
                    {line.quantity === 1 ? "unit" : "units"}
                  </span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-200/70 text-[11px] font-semibold text-slate-700">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Full Line Inbound
              </span>
            </div>
          </div>

          {/* Step 2: Put in Bin Card */}
          <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="guided-receive-bin"
                className="text-sm font-bold text-slate-900"
              >
                Put in bin
              </label>
              <span className="text-[11px] font-medium text-slate-500">
                {ruleLocked ? "Locked by rule" : effectiveBin ? "Selected" : "Required"}
              </span>
            </div>

            {ruleLocked && effectiveBin ? (
              <div className="min-h-[48px] px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 flex items-center justify-between gap-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2 min-w-0">
                  <Lock className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <span className="font-bold block truncate">
                      {effectiveBin.code} — {effectiveBin.name}
                    </span>
                    {effectiveBin.location && (
                      <span className="text-[11px] text-emerald-700 block truncate">
                        {effectiveBin.location}
                      </span>
                    )}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[10px] font-bold shrink-0">
                  {ruleLabel || "Home bin rule"}
                </span>
              </div>
            ) : (
              <select
                id="guided-receive-bin"
                value={selectedBinId}
                disabled={busy}
                onChange={(e) => onSelectBin(e.target.value)}
                className="w-full min-h-[48px] px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
              >
                <option value="">Select destination bin *</option>
                {bins.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                    {b.location ? ` (${b.location})` : ""}
                  </option>
                ))}
              </select>
            )}

            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Receipt uses full billed quantity; report any shortage or damage separately below.
              </span>
            </p>
          </div>

          {/* Separate Exception Action: Report Issue */}
          <div className="rounded-xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900">Missing, damaged or wrong?</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Logs a supplier issue without altering billed receipt logic
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={onReportIssue}
              className="min-h-[44px] px-3 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-900 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>Report issue</span>
            </button>
          </div>
        </div>

        {/* Step 3: Sticky Bottom Confirmation Sheet */}
        <div className="bg-white border-t border-slate-200 p-4 space-y-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Confirm receipt</h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
              <span className="font-mono font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                {line.quantity} × {line.productName}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="font-mono font-semibold text-slate-900">
                {effectiveBin
                  ? `${effectiveBin.location ? `${effectiveBin.location} · ` : ""}${effectiveBin.code}`
                  : "Choose bin above"}
              </span>
            </div>
          </div>

          {!effectiveBin ? (
            <div className="min-h-[48px] px-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-xs font-semibold text-amber-900 text-center">
              Select a destination bin above before confirming receipt.
            </div>
          ) : (
            <>
              {/* Rider-style Slide-to-Receive Track */}
              <div
                ref={trackRef}
                aria-hidden="true"
                className={`relative w-full h-[56px] rounded-full bg-emerald-50 border border-emerald-200 p-1 flex items-center select-none overflow-hidden ${
                  busy ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                <div className="absolute inset-0 flex items-center justify-center gap-1.5 pl-12 pr-4 pointer-events-none text-xs font-bold text-slate-900">
                  <span>
                    {busy
                      ? "Saving receipt…"
                      : `Slide to receive ${line.quantity} ${line.quantity === 1 ? "unit" : "units"} into ${effectiveBin.code}`}
                  </span>
                  <ChevronsRight className="h-4 w-4 text-emerald-700" />
                </div>

                <div
                  ref={thumbRef}
                  style={{
                    transform: `translateX(${slideX}px)`,
                    transition: dragging ? "none" : "transform 180ms ease-out",
                  }}
                  onMouseDown={(e) => handlePointerDown(e.clientX)}
                  onTouchStart={(e) => handlePointerDown(e.touches[0].clientX)}
                  className="w-[48px] h-[48px] rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md cursor-grab active:cursor-grabbing z-10 touch-none"
                >
                  {busy ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <ArrowRight className="h-5 w-5" />
                  )}
                </div>
              </div>

              {/* Accessible Visible Button Alternative (Required per modern-web-guidance) */}
              <button
                type="button"
                disabled={!canConfirm}
                onClick={onConfirmReceive}
                className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {busy
                    ? "Receiving…"
                    : `Confirm receipt (${line.quantity} → ${effectiveBin.code})`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
