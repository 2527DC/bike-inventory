"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, ArrowRight, Power, CheckSquare, Square, Loader2, PackageOpen } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryTreeSelect, type CategoryTreeSelectRow } from "@/components/category-tree-select";
import { apiFetch, apiTry } from "@/lib/api-client";

interface CategoryProductRow {
  id: string;
  sku: string;
  name: string;
  status: "ACTIVE" | "INACTIVE";
  currentStock: number;
  reorderLevel: number;
  brand: { id: string; name: string } | null;
}

interface ProductsResponse {
  products: CategoryProductRow[];
  total: number;
  activeCount: number;
  inactiveCount: number;
  limit: number;
  offset: number;
}

interface Props {
  categoryId: string;
  categoryName: string;
  mayEdit: boolean;
  activeCategories: CategoryTreeSelectRow[];
  onChanged: () => void;
}

const PAGE_SIZE = 25;

export function CategoryProductsPanel({
  categoryId,
  categoryName,
  mayEdit,
  activeCategories,
  onChanged,
}: Props) {
  const [statusFilter, setStatusFilter] = useState<"ACTIVE" | "INACTIVE" | "ALL">("ACTIVE");
  const [search, setSearch] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [offset, setOffset] = useState(0);
  const [reloadTick, setReloadTick] = useState(0);

  const [data, setData] = useState<ProductsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [targetCategoryId, setTargetCategoryId] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [actionBanner, setActionBanner] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(search.trim());
      setOffset(0);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const requestKey = `${categoryId}|${statusFilter}|${debouncedQ}|${offset}|${reloadTick}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      status: statusFilter,
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    if (debouncedQ) params.set("q", debouncedQ);

    apiTry<ProductsResponse>(`/api/categories/${categoryId}/products?${params.toString()}`).then(
      ({ data: res, error: err }) => {
        if (cancelled) return;
        if (err || !res) {
          setError(err ?? "Could not load products");
        } else {
          setError(null);
          setData(res);
        }
        setLoadedKey(requestKey);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [categoryId, statusFilter, debouncedQ, offset, requestKey]);

  const products = data?.products ?? [];

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const allVisibleSelected = products.length > 0 && products.every((p) => selectedIds.has(p.id));
  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const p of products) next.delete(p.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const p of products) next.add(p.id);
        return next;
      });
    }
  };

  async function applyBulk(action: "MOVE" | "DEACTIVATE" | "ACTIVATE") {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    if (action === "MOVE" && !targetCategoryId) return;

    setApplying(true);
    setActionBanner(null);
    try {
      const res = await apiFetch<{ moved: number; deactivated: number; activated: number }>(
        "/api/categories/bulk-assign",
        {
          method: "POST",
          json: {
            items: ids.map((productId) => ({
              productId,
              action,
              ...(action === "MOVE" ? { targetCategoryId } : {}),
            })),
          },
        }
      );
      setSelectedIds(new Set());
      if (action === "MOVE") {
        setTargetCategoryId(null);
        setActionBanner({ tone: "ok", text: `Moved ${res.moved} product${res.moved === 1 ? "" : "s"}.` });
      } else if (action === "DEACTIVATE") {
        setActionBanner({
          tone: "ok",
          text: `Deactivated ${res.deactivated} product${res.deactivated === 1 ? "" : "s"}.`,
        });
      } else {
        setActionBanner({
          tone: "ok",
          text: `Activated ${res.activated} product${res.activated === 1 ? "" : "s"}.`,
        });
      }
      setReloadTick((k) => k + 1);
      onChanged();
    } catch (e) {
      setActionBanner({
        tone: "err",
        text: e instanceof Error ? e.message : "Could not update selected products",
      });
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(["ACTIVE", "INACTIVE", "ALL"] as const).map((tab) => {
            const count =
              tab === "ACTIVE"
                ? data?.activeCount
                : tab === "INACTIVE"
                  ? data?.inactiveCount
                  : data
                    ? data.activeCount + data.inactiveCount
                    : undefined;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  setOffset(0);
                  setSelectedIds(new Set());
                }}
                className={`px-2.5 min-h-[32px] rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab === "ACTIVE" ? "Active" : tab === "INACTIVE" ? "Inactive" : "All"}
                {count != null ? ` (${count})` : ""}
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search inside ${categoryName}…`}
            className="pl-8 h-8 text-xs bg-slate-50 border-slate-200"
          />
        </div>
      </div>

      {actionBanner && (
        <div
          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
            actionBanner.tone === "ok"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {actionBanner.text}
        </div>
      )}

      {mayEdit && selectedIds.size > 0 && (
        <div className="rounded-lg border border-blue-200 bg-[#edf4ff] p-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-xs font-semibold text-[#185ad8] tabular-nums shrink-0">
            {selectedIds.size} selected
          </span>
          <div className="flex-1 min-w-[180px]">
            <CategoryTreeSelect
              categories={activeCategories}
              value={targetCategoryId}
              onChange={setTargetCategoryId}
              excludeIds={[categoryId]}
              placeholder="Move selected to category…"
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              type="button"
              size="sm"
              variant="primary"
              className="min-h-[36px]"
              disabled={!targetCategoryId || applying}
              onClick={() => void applyBulk("MOVE")}
            >
              {applying ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <ArrowRight className="h-3.5 w-3.5 mr-1" />}
              Move
            </Button>
            {statusFilter !== "INACTIVE" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-[36px] text-amber-700 border-amber-300 hover:bg-amber-50"
                disabled={applying}
                onClick={() => void applyBulk("DEACTIVATE")}
              >
                <Power className="h-3.5 w-3.5 mr-1" />
                Deactivate
              </Button>
            )}
            {statusFilter === "INACTIVE" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-[36px] text-green-700 border-green-300 hover:bg-green-50"
                disabled={applying}
                onClick={() => void applyBulk("ACTIVATE")}
              >
                <Power className="h-3.5 w-3.5 mr-1" />
                Activate
              </Button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading products…
        </div>
      ) : error ? (
        <p className="text-xs text-red-600 py-2">{error}</p>
      ) : products.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-1">
          <PackageOpen className="h-6 w-6 text-slate-300" />
          <span>No {statusFilter === "ALL" ? "" : statusFilter.toLowerCase() + " "}products match</span>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 divide-y divide-slate-200">
          {mayEdit && (
            <div className="px-2.5 py-1.5 flex items-center justify-between bg-slate-100/80 text-[11px] font-medium text-slate-600">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="inline-flex items-center gap-1.5 hover:text-slate-900 cursor-pointer"
              >
                {allVisibleSelected ? (
                  <CheckSquare className="h-3.5 w-3.5 text-[#185ad8]" />
                ) : (
                  <Square className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>Select page ({products.length})</span>
              </button>
              <span className="tabular-nums">
                {offset + 1}–{Math.min(offset + products.length, data?.total ?? products.length)} of{" "}
                {data?.total ?? products.length}
              </span>
            </div>
          )}

          {products.map((p) => {
            const checked = selectedIds.has(p.id);
            return (
              <div
                key={p.id}
                className={`px-2.5 py-2 flex items-center gap-2.5 text-xs ${
                  checked ? "bg-blue-50/70" : "bg-white"
                }`}
              >
                {mayEdit && (
                  <button
                    type="button"
                    onClick={() => toggleSelect(p.id)}
                    aria-label={`Select ${p.name}`}
                    className="p-1 -m-1 shrink-0 cursor-pointer"
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-[#185ad8]" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-300 hover:text-slate-500" />
                    )}
                  </button>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-medium text-slate-900 break-words">{p.name}</p>
                    {p.status === "INACTIVE" && (
                      <Badge variant="danger" className="text-[10px]">
                        Inactive
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
                    {p.sku}
                    {p.brand ? ` · ${p.brand.name}` : ""}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                    Stock {p.currentStock}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {data && data.total > PAGE_SIZE && (
        <div className="flex items-center justify-between text-xs pt-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={offset === 0 || loading}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
          >
            Previous
          </Button>
          <span className="text-slate-500 tabular-nums">
            Page {Math.floor(offset / PAGE_SIZE) + 1} of {Math.ceil(data.total / PAGE_SIZE)}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={offset + PAGE_SIZE >= data.total || loading}
            onClick={() => setOffset(offset + PAGE_SIZE)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
