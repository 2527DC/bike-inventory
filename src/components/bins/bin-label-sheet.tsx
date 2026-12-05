"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Printer, QrCode, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStores } from "@/hooks/use-sites";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("bins:label-sheet");

export interface BinBarcodeLabel {
  id: string;
  code: string;
  barcodeText: string;
  name: string;
  warehouseName: string;
  floor: string | null;
  zone: string | null;
  directions: string | null;
  nonAssemblable: boolean;
  ruleSummary: string;
  barcode: string | null;
}

interface BinLabelSheetProps {
  warehouseId?: string;
  binIds?: string[];
  heading?: string;
  onClose: () => void;
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function BinLabelSheet({
  warehouseId: initialWarehouseId,
  binIds,
  heading,
  onClose,
}: BinLabelSheetProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { stores } = useStores();

  const allWarehouses = stores.flatMap((s) =>
    s.warehouses.map((w) => ({ id: w.id, name: w.name, storeName: s.name }))
  );

  const [pickedWarehouseId, setPickedWarehouseId] = useState(initialWarehouseId ?? "");
  const effectiveWarehouseId =
    binIds && binIds.length > 0
      ? undefined
      : pickedWarehouseId || initialWarehouseId || allWarehouses[0]?.id || "";

  const [labels, setLabels] = useState<BinBarcodeLabel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) {
      dlg.showModal();
    }
  }, []);

  const query =
    binIds && binIds.length > 0
      ? `binIds=${encodeURIComponent(binIds.join(","))}`
      : effectiveWarehouseId
        ? `warehouseId=${encodeURIComponent(effectiveWarehouseId)}`
        : null;

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      const { data, error: err } = await apiTry<{ labels: BinBarcodeLabel[]; total: number }>(
        `/api/bins/labels?${query}`
      );
      if (cancelled) return;
      if (err) {
        log.error("bin label sheet load failed", { query, message: err });
        setError(err);
        setLabels([]);
      } else if (data) {
        setLabels(data.labels);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [query, reloadKey]);

  function handlePrint() {
    if (labels.length === 0) return;

    const itemsHtml = labels
      .map((label) => {
        const img = label.barcode
          ? `<img src="${label.barcode}" alt="${escapeHtml(label.barcodeText)}" />`
          : `<div class="nobarcode">${escapeHtml(label.barcodeText)}</div>`;
        const loc = [label.floor ? `Fl ${label.floor}` : null, label.zone]
          .filter(Boolean)
          .join(" · ");
        return (
          `<div class="label">` +
          `<div class="wh">${escapeHtml(label.warehouseName)}${loc ? ` · ${escapeHtml(loc)}` : ""}</div>` +
          img +
          `<div class="code">${escapeHtml(label.code)}</div>` +
          `<div class="name">${escapeHtml(label.name)}</div>` +
          `<div class="rule">${escapeHtml(label.ruleSummary)}</div>` +
          `</div>`
        );
      })
      .join("");

    const htmlContent =
      `<html><head><title>Bin Rack Barcodes</title><style>` +
      `body { font-family: Arial, Helvetica, sans-serif; margin: 8mm; }` +
      `.sheet { display: flex; flex-wrap: wrap; gap: 5mm; }` +
      `.label { width: 85mm; padding: 3.5mm; border: 1.5px solid #0f172a; border-radius: 2mm; text-align: center; box-sizing: border-box; }` +
      `.wh { font-size: 7.5pt; font-weight: bold; color: #334155; text-transform: uppercase; margin-bottom: 1.5mm; }` +
      `.label img { max-width: 100%; height: 15mm; object-fit: contain; }` +
      `.nobarcode { height: 15mm; line-height: 15mm; font-family: monospace; font-size: 10pt; }` +
      `.code { font-family: "Courier New", monospace; font-size: 18pt; font-weight: bold; letter-spacing: 1px; margin-top: 1mm; color: #0f172a; }` +
      `.name { font-size: 8.5pt; font-weight: 600; color: #1e293b; margin-top: 0.5mm; }` +
      `.rule { font-size: 7pt; color: #1d4ed8; margin-top: 1.5mm; padding-top: 1mm; border-top: 1px dashed #cbd5e1; }` +
      `@media print { .label { page-break-inside: avoid; } }` +
      `</style></head><body><div class="sheet">${itemsHtml}</div></body></html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.top = "-10000px";
    iframe.style.left = "-10000px";
    iframe.style.width = "0";
    iframe.style.height = "0";
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      document.body.removeChild(iframe);
      setWarning("Unable to open print preview on this browser.");
      return;
    }

    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();
    log.info("printing bin barcode labels", { count: labels.length });

    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 600);
    }, 300);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[calc(100%-1.5rem)] max-w-3xl rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/50 [overscroll-behavior:contain]"
    >
      <div className="max-h-[85dvh] overflow-y-auto p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="min-w-0">
            <h1 id={titleId} className="flex items-center gap-2 text-base font-bold text-slate-900">
              <QrCode className="h-4 w-4 text-[#185ad8]" aria-hidden="true" />
              <span>Bin Rack Barcode Labels</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 text-pretty">
              {heading || "Stick each barcode on the physical rack/bin to scan during Stock Audit."}
              {labels.length > 0 && ` · ${labels.length} bin${labels.length === 1 ? "" : "s"}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setReloadKey((k) => k + 1)}
              disabled={loading || !query}
              className="min-h-[40px] gap-1.5 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              <span>Reload</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handlePrint}
              disabled={loading || labels.length === 0}
              className="min-h-[40px] gap-1.5 bg-[#185ad8] text-xs text-white hover:bg-[#1047b3]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print Stickers</span>
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bin label sheet"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {(!binIds || binIds.length === 0) && allWarehouses.length > 0 && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 mb-1.5">
              Warehouse
            </p>
            <div className="flex flex-wrap gap-1.5">
              {allWarehouses.map((w) => {
                const active = effectiveWarehouseId === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setPickedWarehouseId(w.id)}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[#185ad8] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {w.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {warning && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            {warning}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : labels.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No active bins found for this selection.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {labels.map((label) => (
              <div
                key={label.id}
                className="rounded-xl border border-slate-300 bg-slate-50/50 p-3 text-center space-y-1.5"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {label.warehouseName}
                  {label.floor ? ` · Fl ${label.floor}` : ""}
                  {label.zone ? ` · ${label.zone}` : ""}
                </p>
                {label.barcode ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={label.barcode}
                    alt={label.barcodeText}
                    className="mx-auto h-12 max-w-full object-contain bg-white px-2 py-1 rounded border border-slate-200"
                  />
                ) : (
                  <div className="font-mono text-xs text-slate-400 py-2">{label.barcodeText}</div>
                )}
                <p className="font-mono text-lg font-extrabold tracking-wide text-slate-900">
                  {label.code}
                </p>
                <p className="text-xs font-medium text-slate-700">{label.name}</p>
                <p className="text-[11px] font-semibold text-[#185ad8] pt-1 border-t border-dashed border-slate-200">
                  Rule: {label.ruleSummary}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </dialog>
  );
}
