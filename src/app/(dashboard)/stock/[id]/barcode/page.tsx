"use client";

import { use, useState, useEffect, useRef } from "react";
import { Printer, QrCode, Barcode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SkeletonList } from "@/components/ui/skeleton";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { apiTry } from "@/lib/api-client";

interface SerialItem {
  id: string;
  serialCode: string;
  status: string;
  condition: string;
  product: { name: string; sku: string };
}

export default function BarcodePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [serials, setSerials] = useState<SerialItem[]>([]);
  const [productName, setProductName] = useState("");
  const [productSku, setProductSku] = useState("");
  const [barcodeImages, setBarcodeImages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [barcodeType, setBarcodeType] = useState<"code128" | "qrcode">("code128");
  const [printWarning, setPrintWarning] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiTry<SerialItem[]>(`/api/serials?productId=${id}&status=IN_STOCK`)
      .then(({ data }) => {
        if (data) {
          setSerials(data);
          if (data.length > 0) {
            setProductName(data[0].product.name);
            setProductSku(data[0].product.sku);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (serials.length === 0) return;
    async function generateBarcodes() {
      const results = await Promise.allSettled(
        serials.map(async (serial) => {
          const { data, error } = await apiTry<{ image: string }>("/api/barcode", {
            method: "POST",
            json: { text: serial.serialCode, type: barcodeType },
          });
          if (error || !data?.image) throw new Error("Failed");
          return { id: serial.id, image: data.image };
        })
      );
      const images: Record<string, string> = {};
      for (const r of results) {
        if (r.status === "fulfilled") images[r.value.id] = r.value.image;
      }
      setBarcodeImages(images);
    }
    generateBarcodes();
  }, [serials, barcodeType]);

  function escapeHtml(str: string) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function handlePrint() {
    if (!printRef.current) return;
    const safeTitle = escapeHtml(productName);

    // Build barcode items HTML
    let itemsHtml = "";
    serials.forEach((s) => {
      let imgHtml = "";
      if (barcodeImages[s.id]) {
        imgHtml = `<img src="${barcodeImages[s.id]}" alt="${escapeHtml(s.serialCode)}" style="max-width:200px;" />`;
      }
      itemsHtml += `<div class="barcode-item">${imgHtml}<div class="serial-code">${escapeHtml(s.serialCode)}</div><div class="product-name">${safeTitle}</div></div>`;
    });

    const htmlContent = `<html><head><title>Barcodes - ${safeTitle}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        .barcode-grid { display: flex; flex-wrap: wrap; }
        .barcode-item { display: inline-block; text-align: center; margin: 10px; padding: 10px; border: 1px dashed #ccc; }
        .barcode-item img { max-width: 200px; }
        .serial-code { font-family: monospace; font-size: 11px; margin-top: 4px; }
        .product-name { font-size: 10px; color: #666; }
        @media print { .barcode-item { page-break-inside: avoid; } }
      </style></head><body><div class="barcode-grid">${itemsHtml}</div></body></html>`;

    // Use hidden iframe — works on mobile PWA where window.open is blocked
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.top = "-10000px";
    iframe.style.left = "-10000px";
    iframe.style.width = "0";
    iframe.style.height = "0";
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      const win = window.open("", "_blank");
      if (win) {
        win.document.open();
        win.document.write(htmlContent);
        win.document.close();
        setTimeout(() => win.print(), 300);
      } else {
        setPrintWarning("Popup blocked. Please allow popups for this site.");
      }
      return;
    }

    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();

    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 500);
    }, 300);
  }

  return (
    <div className="space-y-4 pb-6">
      <WorkbenchHeader
        eyebrow="Stock & Inventory · Labels"
        title="Unit Barcodes"
        backHref={`/stock/${id}`}
        backLabel="Back to product"
        badge={
          serials.length > 0 ? (
            <Badge variant="default" className="tabular-nums">
              {serials.length} in stock
            </Badge>
          ) : undefined
        }
        subtitle={
          productName ? (
            <span>
              {productName}{" "}
              {productSku && <span className="font-mono text-slate-600">({productSku})</span>}
            </span>
          ) : (
            "Generate printable Code-128 or QR unit labels"
          )
        }
        actions={
          <button
            type="button"
            onClick={handlePrint}
            disabled={serials.length === 0}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white px-4 rounded-lg text-xs font-semibold transition-colors focus-ring cursor-pointer"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print sheet</span>
          </button>
        }
      />

      {printWarning && (
        <div role="alert" className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs text-amber-800 flex items-center justify-between gap-2">
          <span>{printWarning}</span>
          <button
            type="button"
            aria-label="Dismiss print warning"
            onClick={() => setPrintWarning(null)}
            className="p-1 text-amber-600 hover:text-amber-900 text-sm leading-none focus-ring rounded"
          >
            &times;
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <div role="group" aria-label="Label format" className="inline-flex gap-1 bg-slate-100 border border-slate-200/80 rounded-lg p-1 w-full sm:w-auto">
          <button
            type="button"
            aria-pressed={barcodeType === "code128"}
            onClick={() => setBarcodeType("code128")}
            className={`flex-1 sm:flex-none min-h-[40px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors focus-ring cursor-pointer ${
              barcodeType === "code128"
                ? "bg-white shadow-2xs ring-1 ring-slate-200/80 text-slate-900"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Barcode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Barcode (Code 128)</span>
          </button>
          <button
            type="button"
            aria-pressed={barcodeType === "qrcode"}
            onClick={() => setBarcodeType("qrcode")}
            className={`flex-1 sm:flex-none min-h-[40px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors focus-ring cursor-pointer ${
              barcodeType === "qrcode"
                ? "bg-white shadow-2xs ring-1 ring-slate-200/80 text-slate-900"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>QR Code</span>
          </button>
        </div>
      </div>

      {loading ? (
        <SkeletonList count={4} type="card" />
      ) : serials.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white text-center py-12 px-4">
          <QrCode className="h-10 w-10 text-slate-300 mx-auto mb-2.5" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">No serial items in stock</p>
          <p className="text-xs text-slate-500 mt-1">Record an inward with serial tracking to generate barcodes</p>
        </div>
      ) : (
        <div ref={printRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {serials.map((serial) => (
            <Card key={serial.id} className="border-slate-200 rounded-lg shadow-none bg-white">
              <CardContent className="p-3.5 text-center">
                {barcodeImages[serial.id] ? (
                  <img src={barcodeImages[serial.id]} alt={`Barcode for ${serial.serialCode}`} className="mx-auto max-w-full" />
                ) : (
                  <div className="h-16 flex items-center justify-center bg-slate-50 border border-slate-100 rounded">
                    <span className="font-mono text-xs text-slate-500">{serial.serialCode}</span>
                  </div>
                )}
                <p className="font-mono text-[13px] font-bold text-slate-900 tabular-nums mt-2 break-all">{serial.serialCode}</p>
                <div className="mt-1.5 flex items-center justify-center gap-1.5">
                  <Badge variant={serial.condition === "NEW" ? "success" : "warning"} className="text-[10px]">
                    {serial.condition}
                  </Badge>
                </div>
                <p className="product-name text-[11px] text-slate-500 mt-1 line-clamp-1">{productName}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
