"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

const WHEEL_SIZES = ["14", "20", "24", "26", "27.5", "29", "ECYCLE"] as const;

type PriceItem = {
  id: string;
  name: string;
  category: string;
  wheelSize: string | null;
  price: number;
};

export default function PricesPage() {
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"SERVICE" | "PARTS">("SERVICE");
  const [sizeFilter, setSizeFilter] = useState<string | null>(null);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [wheelSize, setWheelSize] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchPrices = useCallback(async () => {
    const res = await fetch("/api/services/prices");
    if (res.ok) setPrices((await res.json()).prices);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  const handleSave = async () => {
    if (!name.trim() || !price) return;
    setSaving(true);

    const res = await fetch("/api/services/prices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingId || undefined,
        name: name.trim(),
        category: tab,
        price: parseFloat(price),
        wheelSize: tab === "PARTS" ? wheelSize : null,
      }),
    });

    if (res.ok) {
      resetForm();
      fetchPrices();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this item?")) return;
    await fetch("/api/services/prices", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetchPrices();
  };

  const handleEdit = (item: PriceItem) => {
    setEditingId(item.id);
    setName(item.name);
    setPrice(item.price.toString());
    setWheelSize(item.wheelSize);
    setTab(item.category as "SERVICE" | "PARTS");
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setName("");
    setPrice("");
    setWheelSize(null);
  };

  const catItems = prices.filter((p) => p.category === tab);
  const filtered = tab === "PARTS" && sizeFilter
    ? catItems.filter((p) => !p.wheelSize || p.wheelSize === sizeFilter)
    : catItems;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" aria-label="Loading price list" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24 max-w-4xl">
      <WorkbenchHeader
        eyebrow="Workshop Catalog"
        title="Service & Spares Price List"
        subtitle="Standard labor rates and spare part pricing by wheel size"
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => { resetForm(); setShowForm(true); }}
            className="min-h-[44px] sm:min-h-[36px] gap-1.5"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Item</span>
          </Button>
        }
      />

      {/* Category tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setTab("SERVICE")}
          className={`min-h-[44px] sm:min-h-[36px] rounded-md font-semibold text-xs sm:text-sm transition-colors tabular-nums focus-ring ${
            tab === "SERVICE" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Service ({prices.filter((p) => p.category === "SERVICE").length})
        </button>
        <button
          type="button"
          onClick={() => setTab("PARTS")}
          className={`min-h-[44px] sm:min-h-[36px] rounded-md font-semibold text-xs sm:text-sm transition-colors tabular-nums focus-ring ${
            tab === "PARTS" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Parts ({prices.filter((p) => p.category === "PARTS").length})
        </button>
      </div>

      {/* Wheel size filter for parts */}
      {tab === "PARTS" && (
        <search aria-label="Filter spare parts by wheel size" className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
          <button
            type="button"
            onClick={() => setSizeFilter(null)}
            className={`shrink-0 min-h-[40px] sm:min-h-[32px] rounded-full px-3 text-xs font-semibold border transition-colors focus-ring ${
              !sizeFilter
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            All
          </button>
          {WHEEL_SIZES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSizeFilter(sizeFilter === s ? null : s)}
              className={`shrink-0 min-h-[40px] sm:min-h-[32px] rounded-full px-3 text-xs font-semibold border transition-colors tabular-nums focus-ring ${
                sizeFilter === s
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {s === "ECYCLE" ? "E-Cycle" : `${s}″`}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSizeFilter("UNIVERSAL")}
            className={`shrink-0 min-h-[40px] sm:min-h-[32px] rounded-full px-3 text-xs font-semibold border transition-colors focus-ring ${
              sizeFilter === "UNIVERSAL"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            Universal
          </button>
        </search>
      )}

      {/* Add/Edit form */}
      {showForm && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Item" : "New Item"}
            </h2>
            <div>
              <label htmlFor="price-item-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Item Name
              </label>
              <Input
                id="price-item-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tab === "SERVICE" ? "e.g. Puncture Repair" : "e.g. Brake Shoe Set"}
                className="min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="price-item-amount" className="block text-xs font-semibold text-slate-700 mb-1">
                Price (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">₹</span>
                <Input
                  id="price-item-amount"
                  type="number"
                  inputMode="numeric"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Price"
                  className="pl-7 min-h-[44px] font-semibold tabular-nums"
                />
              </div>
            </div>

            {/* Wheel size selector (parts only) */}
            {tab === "PARTS" && (
              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Wheel Size</label>
                <div className="flex gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setWheelSize(null)}
                    className={`min-h-[40px] sm:min-h-[32px] rounded-full px-3 text-xs font-semibold border transition-colors focus-ring ${
                      !wheelSize
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    All Sizes
                  </button>
                  {WHEEL_SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setWheelSize(s)}
                      className={`min-h-[40px] sm:min-h-[32px] rounded-full px-3 text-xs font-semibold border transition-colors tabular-nums focus-ring ${
                        wheelSize === s
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {s === "ECYCLE" ? "E-Cycle" : `${s}″`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                onClick={handleSave}
                disabled={!name.trim() || !price || saving}
                className="flex-1 min-h-[44px]"
              >
                {saving ? "Saving..." : editingId ? "Update Item" : "Add Item"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={resetForm}
                className="min-h-[44px] px-5"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Price list */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-sm text-slate-500">No items found</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 divide-y divide-slate-200">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 text-sm break-words">{item.name}</div>
                  {item.wheelSize && (
                    <span className="text-xs text-slate-500 tabular-nums">
                      {item.wheelSize === "ECYCLE" ? "E-Cycle" : `${item.wheelSize}″`}
                    </span>
                  )}
                  {!item.wheelSize && tab === "PARTS" && (
                    <span className="text-xs text-slate-400">All sizes</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-sm sm:text-base font-bold text-slate-900 tabular-nums mr-1.5">
                    ₹{item.price.toLocaleString("en-IN")}
                  </span>
                  <button
                    type="button"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => handleEdit(item)}
                    className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-ring"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => handleDelete(item.id)}
                    className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 focus-ring"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="text-center text-xs text-slate-400 tabular-nums">
        {filtered.length} items {sizeFilter && tab === "PARTS" ? `for ${sizeFilter === "UNIVERSAL" ? "universal" : sizeFilter === "ECYCLE" ? "E-Cycle" : sizeFilter + "″"}` : ""}
      </div>
    </div>
  );
}
