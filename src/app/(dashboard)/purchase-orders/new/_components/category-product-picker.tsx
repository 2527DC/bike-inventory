"use client";

import { useState, useEffect, useMemo } from "react";
import { X, Search, Tag, Plus, Check, Loader2, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { apiTry } from "@/lib/api-client";
import { buildCategoryTree, type CategoryTreeNode } from "@/lib/categories/tree";

interface PickerCategory {
  id: string;
  name: string;
  parentId: string | null;
  isActive: boolean;
  _count: { products: number; children: number };
  activeProductsCount?: number;
}

interface PickerProduct {
  id: string;
  sku: string;
  name: string;
  currentStock: number;
  reorderLevel: number;
  brand: { name: string } | null;
  category: { id: string; name: string } | null;
}

export interface PickedCategoryProduct {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
}

interface Props {
  vendorId: string;
  vendorName: string;
  onOrder: Set<string>;
  onClose: () => void;
  onAdd: (lines: PickedCategoryProduct[]) => void;
}

function flattenTree(
  nodes: CategoryTreeNode<PickerCategory>[],
  out: Array<{ cat: PickerCategory; depth: number }> = []
): Array<{ cat: PickerCategory; depth: number }> {
  for (const n of nodes) {
    out.push({ cat: n, depth: n.depth });
    if (n.children.length > 0) flattenTree(n.children, out);
  }
  return out;
}

export function CategoryProductPicker({ vendorName, onOrder, onClose, onAdd }: Props) {
  const [categories, setCategories] = useState<PickerCategory[]>([]);
  const [catsLoaded, setCatsLoaded] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [catSearch, setCatSearch] = useState("");
  const [prodSearch, setProdSearch] = useState("");
  const [debouncedProdSearch, setDebouncedProdSearch] = useState("");

  const [products, setProducts] = useState<PickerProduct[]>([]);
  const [loadedProdKey, setLoadedProdKey] = useState<string | null>(null);
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});

  useEffect(() => {
    const t = setTimeout(() => setDebouncedProdSearch(prodSearch.trim()), 250);
    return () => clearTimeout(t);
  }, [prodSearch]);

  useEffect(() => {
    let cancelled = false;
    apiTry<PickerCategory[]>("/api/categories").then(({ data }) => {
      if (cancelled) return;
      const list = (data ?? []).filter(
        (c) => c.isActive && (c.activeProductsCount ?? c._count.products) > 0
      );
      setCategories(list);
      if (list.length > 0) {
        setSelectedCategoryId((prev) => prev || list[0].id);
      }
      setCatsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const orderedCategories = useMemo(() => {
    const flat = flattenTree(buildCategoryTree(categories));
    const q = catSearch.trim().toLowerCase();
    if (!q) return flat;
    return flat.filter(({ cat }) => cat.name.toLowerCase().includes(q));
  }, [categories, catSearch]);

  const prodKey = selectedCategoryId ? `${selectedCategoryId}|${debouncedProdSearch}` : null;
  const prodLoading = prodKey !== null && loadedProdKey !== prodKey;

  useEffect(() => {
    if (!selectedCategoryId || !prodKey) return;
    let cancelled = false;
    const params = new URLSearchParams({
      categoryId: selectedCategoryId,
      activeCategoryOnly: "1",
    });
    if (debouncedProdSearch) params.set("q", debouncedProdSearch);

    apiTry<PickerProduct[]>(`/api/products/search?${params.toString()}`).then(({ data }) => {
      if (cancelled) return;
      setProducts(data ?? []);
      setLoadedProdKey(prodKey);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedCategoryId, debouncedProdSearch, prodKey]);

  const toggleProduct = (p: PickerProduct) => {
    setSelectedQty((prev) => {
      if (p.id in prev) {
        const next = { ...prev };
        delete next[p.id];
        return next;
      }
      const suggested = Math.max(1, p.reorderLevel > p.currentStock ? p.reorderLevel - p.currentStock : 1);
      return { ...prev, [p.id]: suggested };
    });
  };

  const pickedList = useMemo(() => {
    const byId = new Map<string, PickerProduct>();
    for (const p of products) byId.set(p.id, p);
    return Object.entries(selectedQty)
      .filter(([, q]) => q >= 1)
      .map(([productId, quantity]) => {
        const p = byId.get(productId);
        return p
          ? { productId, name: p.name, sku: p.sku, quantity }
          : null;
      })
      .filter((x): x is PickedCategoryProduct => x !== null);
  }, [selectedQty, products]);

  // Keep products picked across category switches even if user clicks another category!
  const [pickedCache, setPickedCache] = useState<Record<string, PickerProduct>>({});
  const handleSelectToggle = (p: PickerProduct) => {
    setPickedCache((prev) => ({ ...prev, [p.id]: p }));
    toggleProduct(p);
  };

  const allPickedItems: PickedCategoryProduct[] = Object.entries(selectedQty)
    .filter(([, q]) => q >= 1)
    .map(([productId, quantity]) => {
      const p = pickedCache[productId] ?? products.find((x) => x.id === productId);
      if (!p) return null;
      return { productId, name: p.name, sku: p.sku, quantity };
    })
    .filter((x): x is PickedCategoryProduct => x !== null);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-picker-title"
    >
      <div className="bg-white w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[90dvh] flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 id="cat-picker-title" className="text-sm font-bold text-slate-900 truncate">
              Pick Active Products by Category
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              For {vendorName} · Showing only active products in active categories (name &amp; qty only)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category product picker"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile Horizontal Category Pill Rail (< sm) */}
        <div className="sm:hidden border-b border-slate-200 bg-slate-50 px-3 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-hide shrink-0">
          {!catsLoaded ? (
            <span className="text-xs text-slate-500 flex items-center gap-1.5 py-1">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading categories…
            </span>
          ) : orderedCategories.length === 0 ? (
            <span className="text-xs text-slate-400 py-1">No active categories</span>
          ) : (
            orderedCategories.map(({ cat }) => {
              const active = cat.id === selectedCategoryId;
              const count = cat.activeProductsCount ?? cat._count.products;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`shrink-0 whitespace-nowrap px-3 min-h-[36px] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? "bg-[#185ad8] text-white"
                      : "bg-white border border-slate-200 text-slate-700"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex flex-col sm:flex-row min-h-0">
          {/* Desktop Categories Rail (>= sm) */}
          <div className="hidden sm:flex sm:w-64 border-r border-slate-200 flex-col shrink-0 bg-slate-50/70">
            <div className="p-2 border-b border-slate-200 bg-white">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  type="search"
                  placeholder="Filter categories…"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  className="pl-8 h-8 text-xs"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
              {!catsLoaded ? (
                <div className="p-4 text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading categories…
                </div>
              ) : orderedCategories.length === 0 ? (
                <p className="p-3 text-xs text-slate-400 text-center">No active categories with products</p>
              ) : (
                orderedCategories.map(({ cat, depth }) => {
                  const active = cat.id === selectedCategoryId;
                  const count = cat.activeProductsCount ?? cat._count.products;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      style={{ paddingLeft: `${8 + Math.min(depth, 3) * 12}px` }}
                      className={`w-full pr-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? "bg-[#185ad8] text-white font-semibold"
                          : "text-slate-700 hover:bg-slate-200/60"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Tag className="h-3 w-3 shrink-0 opacity-80" />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span
                        className={`text-[10px] tabular-nums shrink-0 px-1.5 py-0.5 rounded-full ${
                          active ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-600"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Products List */}
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="p-2.5 border-b border-slate-200">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input
                  type="search"
                  placeholder="Search active products in this category…"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {prodLoading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading active products…
                </div>
              ) : products.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 flex flex-col items-center gap-1.5">
                  <PackageOpen className="h-7 w-7 text-slate-300" />
                  <span>No active products found in this category</span>
                </div>
              ) : (
                products.map((p) => {
                  const alreadyOnPo = onOrder.has(p.id);
                  const isPicked = p.id in selectedQty;
                  const qty = selectedQty[p.id] ?? 1;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl border p-3 space-y-2 ${
                        alreadyOnPo
                          ? "border-slate-200 bg-slate-50 opacity-65"
                          : isPicked
                            ? "border-[#185ad8]/50 bg-[#edf4ff]/50"
                            : "border-slate-200 bg-white"
                      }`}
                    >
                      <button
                        type="button"
                        disabled={alreadyOnPo}
                        onClick={() => handleSelectToggle(p)}
                        className="w-full min-w-0 text-left flex items-start gap-2.5 cursor-pointer disabled:cursor-default"
                      >
                        <span
                          className={`mt-0.5 h-5 w-5 rounded border inline-flex items-center justify-center shrink-0 ${
                            alreadyOnPo
                              ? "border-slate-300 bg-slate-200 text-slate-500"
                              : isPicked
                                ? "border-[#185ad8] bg-[#185ad8] text-white"
                                : "border-slate-300 bg-white"
                          }`}
                        >
                          {(isPicked || alreadyOnPo) && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs sm:text-sm font-semibold text-slate-900 break-words">
                              {p.name}
                            </p>
                            {alreadyOnPo && (
                              <Badge variant="default" className="text-[10px]">
                                Already in list
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                            {p.sku}
                            {p.brand ? ` · ${p.brand.name}` : ""} · Stock: {p.currentStock}
                            {p.reorderLevel > 0 ? ` · Reorder ≤ ${p.reorderLevel}` : ""}
                          </p>
                        </div>
                      </button>

                      {isPicked && !alreadyOnPo && (
                        <div className="pl-7 flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-semibold text-slate-600">Order Qty</span>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Decrease quantity for ${p.name}`}
                              onClick={() =>
                                setSelectedQty((prev) => ({
                                  ...prev,
                                  [p.id]: Math.max(1, (prev[p.id] ?? 1) - 1),
                                }))
                              }
                              className="h-10 w-10 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-base inline-flex items-center justify-center active:bg-slate-100 cursor-pointer"
                            >
                              −
                            </button>
                            <Input
                              id={`cat-qty-${p.id}`}
                              type="number"
                              inputMode="numeric"
                              min={1}
                              value={qty}
                              onChange={(e) =>
                                setSelectedQty((prev) => ({
                                  ...prev,
                                  [p.id]: Math.max(1, parseInt(e.target.value, 10) || 1),
                                }))
                              }
                              className="w-14 h-10 text-sm font-bold text-center tabular-nums px-1"
                            />
                            <button
                              type="button"
                              aria-label={`Increase quantity for ${p.name}`}
                              onClick={() =>
                                setSelectedQty((prev) => ({
                                  ...prev,
                                  [p.id]: (prev[p.id] ?? 1) + 1,
                                }))
                              }
                              className="h-10 w-10 rounded-lg border border-slate-300 bg-white text-slate-800 font-bold text-base inline-flex items-center justify-center active:bg-slate-100 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0 rounded-b-2xl">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={allPickedItems.length === 0 && pickedList.length === 0}
            onClick={() => onAdd(allPickedItems.length > 0 ? allPickedItems : pickedList)}
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Selected ({allPickedItems.length})
          </Button>
        </div>
      </div>
    </div>
  );
}
