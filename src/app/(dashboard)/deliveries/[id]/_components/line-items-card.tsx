"use client";

import { useState } from "react";
import { CheckCircle2, PackageCheck, Zap, ShieldCheck, Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineItem, formatINR } from "./types";
import { classifyInvoiceLine, type OutwardItemClass } from "@/lib/deliveries/item-class";

interface LineItemsCardProps {
  lineItems: LineItem[] | null;
}

const CLASS_BADGE_STYLE: Record<OutwardItemClass, string> = {
  BICYCLE: "bg-blue-50 text-blue-700 border-blue-200",
  SECOND_HAND: "bg-purple-50 text-purple-700 border-purple-200",
  SPARE_ACCESSORY: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SERVICE: "bg-slate-100 text-slate-700 border-slate-300",
};

export function LineItemsCard({ lineItems }: LineItemsCardProps) {
  const [packedSet, setPackedSet] = useState<Set<string>>(new Set());
  const [showRules, setShowRules] = useState(false);

  if (!lineItems || lineItems.length === 0) return null;

  const hasEBike = lineItems.some((item) =>
    /e-cycle|ebike|e-bike|electric|emotorad|hero lectro|toutche|ampere/i.test(`${item.name} ${item.sku}`)
  );

  const toggleItem = (key: string) => {
    setPackedSet((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const classifiedLines = lineItems.map((item) => ({
    ...item,
    classification: classifyInvoiceLine(item),
  }));

  const classCounts = classifiedLines.reduce(
    (acc, l) => {
      acc[l.classification.itemClass] = (acc[l.classification.itemClass] || 0) + 1;
      return acc;
    },
    {} as Record<OutwardItemClass, number>
  );

  const totalCheckCount = lineItems.length + (hasEBike ? 1 : 0);

  return (
    <Card className="mb-3 border-slate-200">
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-2 gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <PackageCheck className="h-3.5 w-3.5 text-slate-600" />
              Invoice & Outward Class Checklist ({packedSet.size}/{totalCheckCount})
            </p>
            <div className="flex flex-wrap items-center gap-1 mt-1">
              {classCounts.BICYCLE ? (
                <Badge variant="info" className="text-[10px]">
                  {classCounts.BICYCLE} Tracked Bicycle(s)
                </Badge>
              ) : null}
              {classCounts.SPARE_ACCESSORY ? (
                <Badge variant="success" className="text-[10px]">
                  {classCounts.SPARE_ACCESSORY} Spare/Accessory
                </Badge>
              ) : null}
              {classCounts.SERVICE ? (
                <Badge variant="default" className="text-[10px]">
                  {classCounts.SERVICE} Non-Stock Service
                </Badge>
              ) : null}
              {classCounts.SECOND_HAND ? (
                <Badge variant="warning" className="text-[10px]">
                  {classCounts.SECOND_HAND} Second-Hand (SH)
                </Badge>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            className="px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[10px] font-medium text-slate-600 hover:bg-slate-100 flex items-center gap-1 shrink-0"
          >
            <Info className="h-3 w-3" />
            {showRules ? "Hide Class Rules" : "Outward Rules"}
          </button>
        </div>

        {showRules && (
          <div className="mb-2.5 rounded-lg border border-blue-200 bg-blue-50/60 p-2.5 text-[11px] space-y-1 text-slate-700">
            <p className="font-semibold text-blue-900 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
              Bicycle-First Outward Verification Policy (INV-089)
            </p>
            <p>• <strong>Bicycles:</strong> Tracked by frame sticker (<code className="font-mono">U-xxxxxx</code>) + floor stock hold & RFS build gate.</p>
            <p>• <strong>Second-Hand Cycles:</strong> Verified against <code className="font-mono">SH-xxxx</code> registry; excluded from new-cycle floor stock holds.</p>
            <p>• <strong>Spares & Accessories:</strong> Quantity-checked against catalog <code className="font-mono">StockLevel</code>; untracked spares never invent stock.</p>
            <p>• <strong>Services / Labour:</strong> Non-stock lines — never reserve or deduct physical inventory.</p>
          </div>
        )}

        <div className="space-y-1.5">
          {classifiedLines.map((item, i) => {
            const key = `item-${i}`;
            const checked = packedSet.has(key);
            const cls = item.classification;
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleItem(key)}
                className={`w-full flex items-center justify-between text-left rounded-lg px-2.5 py-2 border transition-colors ${
                  checked
                    ? "bg-emerald-50/70 border-emerald-200"
                    : "bg-slate-50/60 border-slate-200 hover:bg-slate-100/70"
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${checked ? "text-emerald-600" : "text-slate-300"}`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-medium text-slate-900 truncate">{item.name}</p>
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${CLASS_BADGE_STYLE[cls.itemClass]}`}
                      >
                        {cls.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {item.sku} | Qty: {item.quantity} ·{" "}
                      <span className="text-slate-400">
                        {cls.requiresFloorStockHold ? "Stock-checked" : "Non-stock (No hold)"}
                      </span>
                    </p>
                  </div>
                </div>
                {item.rate > 0 && (
                  <p className="text-xs font-medium text-slate-700 shrink-0 ml-2 tabular-nums">
                    {formatINR(item.rate * item.quantity)}
                  </p>
                )}
              </button>
            );
          })}
          {hasEBike && (
            <button
              type="button"
              onClick={() => toggleItem("ebike-charger")}
              className={`w-full flex items-center justify-between text-left rounded-lg px-2.5 py-1.5 border transition-colors ${
                packedSet.has("ebike-charger")
                  ? "bg-emerald-50/70 border-emerald-200"
                  : "bg-amber-50 border-amber-200 hover:bg-amber-100/60"
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    packedSet.has("ebike-charger") ? "text-emerald-600" : "text-amber-500"
                  }`}
                />
                <div>
                  <p className="text-xs font-semibold text-amber-900 flex items-center gap-1">
                    <Zap className="h-3 w-3 text-amber-600" /> E-Cycle Charger, Keys & Battery Kit
                  </p>
                  <p className="text-[10px] text-amber-700">Mandatory check for electric cycles</p>
                </div>
              </div>
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
