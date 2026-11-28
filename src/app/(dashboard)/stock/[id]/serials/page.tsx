"use client";

import { use, useState, useEffect } from "react";
import Link from "next/link";
import { QrCode, Boxes, CheckCircle2, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { SkeletonList } from "@/components/ui/skeleton";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";

interface SerialItem {
  id: string;
  serialCode: string;
  status: string;
  condition: string;
  receivedAt: string;
  soldAt: string | null;
  customerName: string | null;
  saleInvoiceNo: string | null;
  product: { name: string; sku: string };
  bin: { code: string; location: string } | null;
}

export default function SerialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [serials, setSerials] = useState<SerialItem[]>([]);
  const [productName, setProductName] = useState("");
  const [productSku, setProductSku] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/serials?productId=${id}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) {
          setSerials(res.data);
          if (res.data.length > 0) {
            setProductName(res.data[0].product.name);
            setProductSku(res.data[0].product.sku);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const inStock = serials.filter((s) => s.status === "IN_STOCK").length;
  const sold = serials.filter((s) => s.status === "SOLD").length;

  return (
    <div className="space-y-4 pb-6">
      <WorkbenchHeader
        eyebrow="Stock & Inventory · Unit Ledger"
        title="Serial Items"
        backHref={`/stock/${id}`}
        backLabel="Back to product"
        subtitle={
          productName ? (
            <span>
              {productName}{" "}
              {productSku && <span className="font-mono text-slate-600">({productSku})</span>}
            </span>
          ) : (
            "Individual serial-tracked units and dispatch history"
          )
        }
        actions={
          <Link
            href={`/stock/${id}/barcode`}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 text-xs font-semibold text-white transition-colors focus-ring"
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Barcodes</span>
          </Link>
        }
      />

      <div className="grid grid-cols-3 gap-2.5">
        <KpiTile
          label="Total Units"
          value={serials.length.toLocaleString("en-IN")}
          icon={<Boxes className="h-4 w-4" />}
        />
        <KpiTile
          label="In Stock"
          value={inStock.toLocaleString("en-IN")}
          tone="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiTile
          label="Sold"
          value={sold.toLocaleString("en-IN")}
          tone="info"
          icon={<ShoppingBag className="h-4 w-4" />}
        />
      </div>

      {loading ? (
        <SkeletonList count={5} type="card" />
      ) : (
        <div className="space-y-2">
          {serials.map((s) => {
            const accent =
              s.status === "IN_STOCK"
                ? "border-l-green-600"
                : s.status === "SOLD"
                ? "border-l-blue-600"
                : s.status === "DAMAGED"
                ? "border-l-red-600"
                : "border-l-amber-500";
            return (
              <Card key={s.id} className={`border-slate-200 border-l-4 ${accent} rounded-lg shadow-none bg-white`}>
                <CardContent className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums break-all">
                          {s.serialCode}
                        </span>
                        {s.bin && (
                          <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                            {s.bin.code}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                        Received: {new Date(s.receivedAt).toLocaleDateString("en-IN")}
                        {s.soldAt && ` · Sold: ${new Date(s.soldAt).toLocaleDateString("en-IN")}`}
                      </p>
                      {s.customerName && (
                        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                          Customer: <span className="font-medium text-slate-800">{s.customerName}</span>
                          {s.saleInvoiceNo ? ` · Inv: ${s.saleInvoiceNo}` : ""}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <Badge
                        variant={
                          s.status === "IN_STOCK"
                            ? "success"
                            : s.status === "SOLD"
                            ? "info"
                            : s.status === "DAMAGED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {s.status.replace("_", " ")}
                      </Badge>
                      <p className="text-[11px] font-medium text-slate-500 mt-1 uppercase tracking-wide">{s.condition}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!loading && serials.length === 0 && (
        <div className="rounded-lg border border-slate-200 bg-white text-center py-12 px-4">
          <QrCode className="h-10 w-10 text-slate-300 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-500">No serial items for this product</p>
        </div>
      )}
    </div>
  );
}
