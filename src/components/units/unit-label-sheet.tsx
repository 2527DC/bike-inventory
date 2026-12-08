"use client";

import { useEffect, useState } from "react";
import { Download, Printer, QrCode, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("units:label-sheet");

/**
 * Printable labels for physical items (R46, plan 1709 Part H).
 *
 * Every item carries its own code — `U-000086` — and the label is stuck on the product, so the
 * sheet shows the code twice: as a Code 128 barcode a scanner reads, and in large type a person
 * reads. Product name and SKU sit under it so a label found on the floor still means something.
 *
 * The barcodes arrive already rendered from `/api/units/labels`; this component never calls
 * `/api/barcode` per label.
 *
 * Printing goes through a hidden iframe rather than `window.open`, which is blocked in the
 * installed PWA — the same approach as `stock/[id]/barcode`.
 */

export interface UnitLabel {
  id: string;
  unitCode: string;
  productName: string;
  sku: string;
  brand: string | null;
  binCode: string | null;
  nonAssemblable: boolean;
  status: string;
  barcode: string | null;
}

interface UnitLabelSheetProps {
  /** Exactly one of these three. `unitIds` is what "Generate unit codes" hands over. */
  unitIds?: string[];
  binId?: string;
  inboundShipmentId?: string;
  /** Shown above the sheet, e.g. "48 new codes · Godown". */
  heading?: string;
  /** Rendered as a modal with a close button when given; inline otherwise. */
  onClose?: () => void;
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildQuery(props: UnitLabelSheetProps): string | null {
  if (props.unitIds && props.unitIds.length > 0) {
    return `unitIds=${encodeURIComponent(props.unitIds.join(","))}`;
  }
  if (props.binId) return `binId=${encodeURIComponent(props.binId)}`;
  if (props.inboundShipmentId) return `inboundShipmentId=${encodeURIComponent(props.inboundShipmentId)}`;
  return null;
}

export function UnitLabelSheet(props: UnitLabelSheetProps) {
  const { heading, onClose } = props;
  const [labels, setLabels] = useState<UnitLabel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const query = buildQuery(props);
  // Bumped by the Reload button. The effect must not set state synchronously (cascading
  // renders), so the spinner is turned on in the click handler and off after the await.
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    (async () => {
      const { data, error: err } = await apiTry<{ labels: UnitLabel[]; total: number }>(
        `/api/units/labels?${query}`
      );
      if (cancelled) return;
      if (err) {
        log.error("label sheet load failed", { query, message: err });
        setError(err);
        setLabels([]);
      } else if (data) {
        setError(null);
        setLabels(data.labels);
        log.info("label sheet loaded", { count: data.labels.length });
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [query, reloadKey]);

  function reload() {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }

  function handlePrint() {
    if (labels.length === 0) return;

    const itemsHtml = labels
      .map((label) => {
        const img = label.barcode
          ? `<img src="${label.barcode}" alt="${escapeHtml(label.unitCode)}" />`
          : `<div class="nobarcode">no barcode</div>`;
        return (
          `<div class="label">${img}` +
          `<div class="code">${escapeHtml(label.unitCode)}</div>` +
          `<div class="name">${escapeHtml(label.productName)}</div>` +
          `<div class="sku">${escapeHtml(label.sku)}</div>` +
          `</div>`
        );
      })
      .join("");

    const htmlContent =
      `<html><head><title>Unit labels</title><style>` +
      `body { font-family: Arial, Helvetica, sans-serif; margin: 8mm; }` +
      `.sheet { display: flex; flex-wrap: wrap; gap: 4mm; }` +
      `.label { width: 52mm; padding: 2mm; border: 1px dashed #bbb; text-align: center; box-sizing: border-box; }` +
      `.label img { max-width: 100%; height: 12mm; object-fit: contain; }` +
      `.nobarcode { height: 12mm; line-height: 12mm; font-size: 7pt; color: #999; }` +
      `.code { font-family: "Courier New", monospace; font-size: 14pt; font-weight: bold; letter-spacing: 0.5px; }` +
      `.name { font-size: 7pt; margin-top: 1mm; overflow: hidden; }` +
      `.sku { font-size: 6.5pt; color: #666; font-family: "Courier New", monospace; }` +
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
      const win = window.open("", "_blank");
      if (win) {
        win.document.open();
        win.document.write(htmlContent);
        win.document.close();
        setTimeout(() => win.print(), 300);
      } else {
        log.warn("print blocked — no iframe document and popup refused");
        setWarning("The print window was blocked. Allow popups for this site and try again.");
      }
      return;
    }

    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();
    log.info("printing unit labels", { count: labels.length });

    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 500);
    }, 300);
  }

  async function handleDownloadPdf() {
    if (labels.length === 0) return;
    setDownloadingPdf(true);
    setWarning(null);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const cols = 3;
      const rowsPerPage = 7;
      const marginX = 10;
      const marginY = 12;
      const gapX = 4;
      const gapY = 4;
      const cardW = (210 - marginX * 2 - gapX * (cols - 1)) / cols; // ~60.6mm
      const cardH = 36;

      labels.forEach((label, idx) => {
        const indexOnPage = idx % (cols * rowsPerPage);
        if (idx > 0 && indexOnPage === 0) doc.addPage();
        const col = indexOnPage % cols;
        const row = Math.floor(indexOnPage / cols);
        const x = marginX + col * (cardW + gapX);
        const y = marginY + row * (cardH + gapY);

        doc.setDrawColor(190, 196, 206);
        doc.setLineDashPattern([1, 1], 0);
        doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5);
        doc.setLineDashPattern([], 0);

        if (label.barcode) {
          try {
            doc.addImage(label.barcode, "PNG", x + 3, y + 2.5, cardW - 6, 13, undefined, "FAST");
          } catch {
            // Fallback to text-only if PNG embedding fails
          }
        }

        doc.setFont("courier", "bold");
        doc.setFontSize(11);
        doc.setTextColor(15, 23, 42);
        doc.text(label.unitCode, x + cardW / 2, y + 20.5, { align: "center", maxWidth: cardW - 4 });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(51, 65, 85);
        doc.text(label.productName.slice(0, 34), x + cardW / 2, y + 26, { align: "center", maxWidth: cardW - 4 });

        doc.setFont("courier", "normal");
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(label.sku || "", x + cardW / 2, y + 31, { align: "center", maxWidth: cardW - 4 });
      });

      const fileSlug = props.inboundShipmentId
        ? `inward-labels-${props.inboundShipmentId.slice(-6)}.pdf`
        : props.binId
          ? `bin-labels-${props.binId.slice(-6)}.pdf`
          : `cycle-serial-labels-${labels.length}.pdf`;
      doc.save(fileSlug);
      log.info("downloaded unit labels PDF", { count: labels.length, fileSlug });
    } catch (err) {
      log.error("PDF label download failed", { message: err instanceof Error ? err.message : String(err) });
      setWarning("Could not build PDF right now. Use Print → Save as PDF instead.");
    } finally {
      setDownloadingPdf(false);
    }
  }

  const body = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <QrCode className="h-4 w-4 text-[#185ad8]" />
            <span>Item labels</span>
          </div>
          <p className="text-xs text-slate-500">
            {heading || "One label per item — stick it on the product."}
            {labels.length > 0 && ` · ${labels.length} label${labels.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={reload} disabled={loading} className="h-9 gap-1.5 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Reload
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void handleDownloadPdf()}
            disabled={loading || labels.length === 0 || downloadingPdf}
            className="h-9 gap-1.5 border-[#185ad8]/40 text-xs font-semibold text-[#185ad8] hover:bg-blue-50"
          >
            <Download className="h-4 w-4" /> {downloadingPdf ? "Building PDF…" : "Download PDF"}
          </Button>
          <Button
            size="sm"
            onClick={handlePrint}
            disabled={loading || labels.length === 0}
            className="h-9 gap-1.5 bg-[#185ad8] text-xs text-white hover:bg-[#1047b3]"
          >
            <Printer className="h-4 w-4" /> Print
          </Button>
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {warning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-700">
          {warning}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading && query ? (
        <div className="py-10 text-center text-xs text-slate-400">Preparing labels…</div>
      ) : labels.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
          Nothing to print here yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {labels.map((label) => (
            <div
              key={label.id}
              className="rounded-xl border border-slate-200 bg-white p-3 text-center"
            >
              {label.barcode ? (
                // eslint-disable-next-line @next/next/no-img-element -- a data: URI, not a file to optimise
                <img src={label.barcode} alt={label.unitCode} className="mx-auto h-12 w-full object-contain" />
              ) : (
                <div className="flex h-12 items-center justify-center rounded bg-slate-50 text-[10px] text-slate-400">
                  no barcode
                </div>
              )}
              <div className="mt-1 font-mono text-base font-bold tracking-tight text-slate-900 tabular-nums">
                {label.unitCode}
              </div>
              <div className="truncate text-[11px] text-slate-600" title={label.productName}>
                {label.productName}
              </div>
              <div className="font-mono text-[10px] text-slate-400">{label.sku}</div>
              {(label.binCode || label.nonAssemblable || label.status === "EXPECTED") && (
                <div className="mt-1 flex items-center justify-center gap-1 text-[10px] text-slate-400">
                  {label.status === "EXPECTED" && <span className="text-[#185ad8] font-medium">Awaiting arrival</span>}
                  {label.binCode && <span className="font-mono">{label.binCode}</span>}
                  {label.nonAssemblable && <span className="text-amber-600">No assembly</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (!onClose) return body;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl duration-200 animate-in slide-in-from-bottom-5 sm:rounded-2xl sm:zoom-in-95">
        {body}
      </div>
    </div>
  );
}
