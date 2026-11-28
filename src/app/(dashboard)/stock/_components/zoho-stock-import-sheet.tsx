"use client";

import { useState, useCallback, useMemo, useEffect, useId } from "react";
import {
  Cloud,
  Loader2,
  CheckCircle2,
  X,
  CheckSquare,
  Square,
  Search,
  Layers,
  Tags,
  Database,
  RefreshCw,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/error-banner";
import { apiFetch, apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("stock:zoho-import-sheet");

export interface ZohoProductItem {
  zohoId: string;
  name: string;
  sku: string;
  sellingPrice: number;
  costPrice?: number;
  gstRate?: number;
  hsnCode?: string;
  brandName?: string | null;
  brandIsNew?: boolean;
  categoryName?: string | null;
  categoryId?: string;
  categoryIsNew?: boolean;
  status: "new" | "update";
  zohoStatus: "active" | "inactive";
  modifiedDate?: string;
  raw?: Record<string, unknown>;
}

export interface ZohoPreviewCounts {
  totalActive?: number;
  total?: number;
  newProducts?: number;
  new?: number;
  existingProducts?: number;
  update?: number;
  existing?: number;
  newBrands?: number;
  brandsToCreate?: number;
  newCategories?: number;
  categoriesToCreate?: number;
}

export interface ZohoCacheMeta {
  hasCache?: boolean;
  source?: "cache" | "delta" | "full";
  cachedCatalogTotal: number;
  cachedAt: string | null;
  apiCallsMade?: number;
  deltaUpdatedCount?: number;
}

export interface ZohoPreviewApiResponse {
  products?: Record<string, unknown>[];
  items?: Record<string, unknown>[];
  rows?: Record<string, unknown>[];
  counts?: ZohoPreviewCounts;
  summary?: ZohoPreviewCounts;
  cache?: ZohoCacheMeta;
  lookupQuery?: string;
  window?: {
    mode: "preset" | "custom" | "all";
    from: string;
    to: string;
    days?: number;
  };
}

export interface ZohoImportApiResponse {
  created?: number;
  productsCreated?: number;
  createdCount?: number;
  updated?: number;
  productsUpdated?: number;
  updatedCount?: number;
  createdBrands?: number;
  brandsCreated?: number;
  newBrands?: number;
  createdCategories?: number;
  categoriesCreated?: number;
  newCategories?: number;
  errors?: string[];
  message?: string;
}

export interface ZohoStockImportSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

type ImportStep = "idle" | "previewing" | "review" | "importing" | "success";
type WindowPreset = "3" | "7" | "30" | "180" | "365" | "all" | "custom";

const WINDOW_OPTIONS: { key: WindowPreset; label: string }[] = [
  { key: "3", label: "3 days" },
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
  { key: "180", label: "6 months" },
  { key: "365", label: "1 year" },
  { key: "all", label: "All Active" },
  { key: "custom", label: "From → To" },
];

function getTodayIstStr(): string {
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000);
  return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, "0")}-${String(
    ist.getUTCDate()
  ).padStart(2, "0")}`;
}

function getDaysAgoIstStr(daysBack: number): string {
  const istMs = Date.now() + 5.5 * 3600 * 1000 - daysBack * 86400 * 1000;
  const d = new Date(istMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

function formatCacheTimestamp(iso: string | null | undefined): string {
  if (!iso) return "Not cached yet";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeProductItem(item: Record<string, unknown>, idx: number): ZohoProductItem {
  const zohoId = String(
    item.zohoId || item.id || item.itemId || item.item_id || item.sku || `item-${idx}`
  );
  const name = String(item.name || item.productName || item.item_name || "Unnamed Product");
  const sku = String(item.sku || item.itemCode || item.item_code || "—");

  const sellingPrice = Number(item.sellingPrice ?? item.rate ?? item.price ?? 0);
  const costPrice =
    item.costPrice !== undefined && item.costPrice !== null
      ? Number(item.costPrice)
      : item.purchaseRate !== undefined && item.purchaseRate !== null
        ? Number(item.purchaseRate)
        : item.cost !== undefined && item.cost !== null
          ? Number(item.cost)
          : undefined;

  const gstRate =
    typeof item.gstRate === "number" && !Number.isNaN(item.gstRate) ? item.gstRate : undefined;
  const hsnCode = typeof item.hsnCode === "string" ? item.hsnCode : undefined;
  const categoryId = typeof item.categoryId === "string" ? item.categoryId : undefined;
  const modifiedDate = typeof item.modifiedDate === "string" ? item.modifiedDate : undefined;

  const brandObj =
    item.brand && typeof item.brand === "object" ? (item.brand as { name?: string }) : null;
  const brandName =
    typeof item.brandName === "string"
      ? item.brandName
      : typeof item.brand === "string"
        ? item.brand
        : brandObj?.name || null;

  const brandIsNew = Boolean(
    item.brandIsNew === true ||
      item.brandStatus === "new" ||
      item.brandStatus === "create" ||
      item.isNewBrand === true
  );

  const catObj =
    item.category && typeof item.category === "object"
      ? (item.category as { name?: string })
      : null;
  const categoryName =
    typeof item.categoryName === "string"
      ? item.categoryName
      : typeof item.category === "string"
        ? item.category
        : catObj?.name || null;

  const categoryIsNew = Boolean(
    item.categoryIsNew === true ||
      item.categoryStatus === "new" ||
      item.categoryStatus === "create" ||
      item.isNewCategory === true
  );

  const status: "new" | "update" =
    item.status === "new" || item.isNew === true || item.status === "create" ? "new" : "update";

  const zohoStatus: "active" | "inactive" =
    item.zohoStatus === "inactive" ? "inactive" : "active";

  return {
    zohoId,
    name,
    sku,
    sellingPrice,
    costPrice,
    gstRate,
    hsnCode,
    brandName,
    brandIsNew,
    categoryName,
    categoryId,
    categoryIsNew,
    status,
    zohoStatus,
    modifiedDate,
    raw: item,
  };
}

const PAGE_RENDER_SIZE = 80;
const IMPORT_BATCH_SIZE = 250;

export function ZohoStockImportSheet({
  isOpen,
  onClose,
  onImportComplete,
}: ZohoStockImportSheetProps) {
  const fromInputId = useId();
  const toInputId = useId();
  const rangeErrorId = useId();
  const searchInputId = useId();
  const quickLookupInputId = useId();

  const [step, setStep] = useState<ImportStep>("idle");
  const [preset, setPreset] = useState<WindowPreset>("7");
  const [fromDate, setFromDate] = useState<string>(() => getDaysAgoIstStr(30));
  const [toDate, setToDate] = useState<string>(() => getTodayIstStr());
  const [dateRangeError, setDateRangeError] = useState<string | null>(null);
  const [quickSkuQuery, setQuickSkuQuery] = useState("");

  const [cacheMeta, setCacheMeta] = useState<ZohoCacheMeta | null>(null);
  const [products, setProducts] = useState<ZohoProductItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_RENDER_SIZE);
  const [importProgress, setImportProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  // Direct Zoho Lookup state (includes Inactive Zoho items when search misses active catalog)
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupSearchedFor, setLookupSearchedFor] = useState<string | null>(null);
  const [directLookupItems, setDirectLookupItems] = useState<ZohoProductItem[]>([]);
  const [selectedLookupIds, setSelectedLookupIds] = useState<Set<string>>(new Set());

  const [summaryStats, setSummaryStats] = useState({
    totalActive: 0,
    newProducts: 0,
    existingProducts: 0,
    newBrands: 0,
    newCategories: 0,
  });

  const [importResult, setImportResult] = useState<{
    createdProducts: number;
    updatedProducts: number;
    createdBrands: number;
    createdCategories: number;
  } | null>(null);

  // Check lightweight PostgreSQL cache metadata on open (0 Zoho API calls)
  useEffect(() => {
    if (!isOpen) return;
    setStep("idle");
    setPreset("7");
    setFromDate(getDaysAgoIstStr(30));
    setToDate(getTodayIstStr());
    setDateRangeError(null);
    setQuickSkuQuery("");
    setProducts([]);
    setSelectedIds(new Set());
    setSearch("");
    setVisibleCount(PAGE_RENDER_SIZE);
    setImportProgress(null);
    setLookupLoading(false);
    setLookupSearchedFor(null);
    setDirectLookupItems([]);
    setSelectedLookupIds(new Set());
    setError(null);
    setImportResult(null);

    void (async () => {
      const res = await apiTry<{ cache?: ZohoCacheMeta }>("/api/stock/zoho-preview?metaOnly=1");
      if (res.data?.cache) {
        setCacheMeta(res.data.cache);
      }
    })();
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (step === "previewing" || step === "importing") return;
    onClose();
  }, [step, onClose]);

  const validateCustomDates = useCallback((fromVal: string, toVal: string): string | null => {
    if (!fromVal || !toVal) {
      return "Please select both From and To dates.";
    }
    if (fromVal > toVal) {
      return `From date (${fromVal}) must be on or before To date (${toVal}).`;
    }
    return null;
  }, []);

  const runDirectZohoLookup = useCallback(
    async (rawQuery: string, openIntoReview = false) => {
      const q = rawQuery.trim();
      if (!q) return;

      if (openIntoReview) {
        setStep("previewing");
      }
      setLookupLoading(true);
      setError(null);

      const res = await apiTry<ZohoPreviewApiResponse>(
        `/api/stock/zoho-preview?lookup=${encodeURIComponent(q)}`,
        { timeoutMs: 45_000 }
      );

      setLookupLoading(false);

      if (res.error || !res.data) {
        if (openIntoReview) {
          setError(res.error || `Failed to look up "${q}" in Zoho Inventory.`);
          setStep("idle");
        }
        return;
      }

      const rawList = res.data.items || res.data.products || [];
      const normalized = rawList.map((item, idx) =>
        normalizeProductItem(item as Record<string, unknown>, idx)
      );

      if (openIntoReview) {
        // Standalone SKU lookup from idle screen
        setProducts(normalized);
        // Auto-select active matches; leave inactive matches unticked so staff choose deliberately
        setSelectedIds(
          new Set(normalized.filter((p) => p.zohoStatus === "active").map((p) => p.zohoId))
        );
        setSearch("");
        setLookupSearchedFor(q);
        setDirectLookupItems([]);
        setSelectedLookupIds(new Set());
        setSummaryStats({
          totalActive: normalized.length,
          newProducts: normalized.filter((p) => p.status === "new").length,
          existingProducts: normalized.filter((p) => p.status === "update").length,
          newBrands: new Set(
            normalized.filter((p) => p.brandIsNew && p.brandName).map((p) => p.brandName)
          ).size,
          newCategories: new Set(
            normalized.filter((p) => p.categoryIsNew && p.categoryName).map((p) => p.categoryName)
          ).size,
        });
        setStep("review");
      } else {
        // Fallback lookup inside review screen when active catalog search returned 0 matches
        setLookupSearchedFor(q);
        setDirectLookupItems(normalized);
        setSelectedLookupIds(
          new Set(normalized.filter((p) => p.zohoStatus === "active").map((p) => p.zohoId))
        );
      }
    },
    []
  );

  const fetchPreview = useCallback(
    async (
      targetPreset: WindowPreset,
      opts?: {
        customFrom?: string;
        customTo?: string;
        syncMode?: "cache" | "delta" | "full";
      }
    ) => {
      const activeFrom = opts?.customFrom ?? fromDate;
      const activeTo = opts?.customTo ?? toDate;
      const syncMode = opts?.syncMode ?? "cache";

      if (targetPreset === "custom") {
        const validationMsg = validateCustomDates(activeFrom, activeTo);
        if (validationMsg) {
          setDateRangeError(validationMsg);
          return;
        }
      }
      setDateRangeError(null);

      setStep("previewing");
      setError(null);
      setProducts([]);
      setSelectedIds(new Set());
      setSearch("");
      setVisibleCount(PAGE_RENDER_SIZE);
      setLookupSearchedFor(null);
      setDirectLookupItems([]);
      setSelectedLookupIds(new Set());

      try {
        const qs = new URLSearchParams();
        if (targetPreset === "all") {
          qs.set("mode", "all");
        } else if (targetPreset === "custom") {
          qs.set("mode", "custom");
          qs.set("from", activeFrom);
          qs.set("to", activeTo);
        } else {
          qs.set("days", targetPreset);
        }
        qs.set("syncMode", syncMode);

        log.info("Fetching Zoho product preview", {
          preset: targetPreset,
          syncMode,
          from: targetPreset === "custom" ? activeFrom : undefined,
          to: targetPreset === "custom" ? activeTo : undefined,
        });

        const res = await apiTry<ZohoPreviewApiResponse>(
          `/api/stock/zoho-preview?${qs.toString()}`,
          { timeoutMs: 90_000 }
        );

        if (res.error || !res.data) {
          const errMsg = res.error || "Failed to fetch preview from Zoho.";
          const isDisconnected =
            errMsg.toLowerCase().includes("not connected") ||
            errMsg.toLowerCase().includes("disconnected") ||
            errMsg.toLowerCase().includes("integration") ||
            errMsg.toLowerCase().includes("credentials");

          const userFriendlyError = isDisconnected
            ? "Zoho Inventory is not connected. Please connect it in Settings > Integrations, then try again."
            : errMsg;

          log.error("Zoho stock preview error", { message: userFriendlyError });
          setError(userFriendlyError);
          setStep("idle");
          return;
        }

        const data = res.data;
        if (data.cache) {
          setCacheMeta(data.cache);
        }

        const rawList =
          data.products || data.items || data.rows || (Array.isArray(data) ? data : []);

        const normalized = rawList.map((item, idx) =>
          normalizeProductItem(item as Record<string, unknown>, idx)
        );

        const counts = (data.counts || data.summary || {}) as Record<string, number | undefined>;
        const totalActive = counts.totalActive ?? counts.total ?? normalized.length;
        const newProducts =
          counts.newProducts ??
          counts.new ??
          normalized.filter((p) => p.status === "new").length;
        const existingProducts =
          counts.existingProducts ??
          counts.existing ??
          counts.update ??
          normalized.filter((p) => p.status === "update").length;

        const newBrandsSet = new Set(
          normalized.filter((p) => p.brandIsNew && p.brandName).map((p) => p.brandName)
        );
        const newCategoriesSet = new Set(
          normalized.filter((p) => p.categoryIsNew && p.categoryName).map((p) => p.categoryName)
        );

        const newBrands = counts.brandsToCreate ?? counts.newBrands ?? newBrandsSet.size;
        const newCategories =
          counts.categoriesToCreate ?? counts.newCategories ?? newCategoriesSet.size;

        setSummaryStats({
          totalActive,
          newProducts,
          existingProducts,
          newBrands,
          newCategories,
        });

        setProducts(normalized);
        setSelectedIds(new Set(normalized.map((p) => p.zohoId)));
        setStep("review");
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Unexpected error during preview fetch";
        log.error("Zoho preview error", { message: msg });
        setError(msg);
        setStep("idle");
      }
    },
    [fromDate, toDate, validateCustomDates]
  );

  const toggleProduct = useCallback((zohoId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(zohoId)) next.delete(zohoId);
      else next.add(zohoId);
      return next;
    });
  }, []);

  const toggleLookupProduct = useCallback((zohoId: string) => {
    setSelectedLookupIds((prev) => {
      const next = new Set(prev);
      if (next.has(zohoId)) next.delete(zohoId);
      else next.add(zohoId);
      return next;
    });
  }, []);

  const filteredProducts = useMemo(() => {
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.brandName && p.brandName.toLowerCase().includes(q)) ||
        (p.categoryName && p.categoryName.toLowerCase().includes(q))
    );
  }, [products, search]);

  // Auto-query Zoho directly (including Inactive items) when a search inside Review yields 0 active matches
  useEffect(() => {
    const q = search.trim();
    if (step !== "review" || q.length < 2 || filteredProducts.length > 0) {
      setDirectLookupItems([]);
      setSelectedLookupIds(new Set());
      setLookupSearchedFor(null);
      return;
    }

    const timer = setTimeout(() => {
      void runDirectZohoLookup(q, false);
    }, 400);

    return () => clearTimeout(timer);
  }, [step, search, filteredProducts.length, runDirectZohoLookup]);

  const displayedProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  const allFilteredSelected = useMemo(() => {
    if (filteredProducts.length === 0) return false;
    return filteredProducts.every((p) => selectedIds.has(p.zohoId));
  }, [filteredProducts, selectedIds]);

  const toggleSelectAll = useCallback(() => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const p of filteredProducts) next.delete(p.zohoId);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const p of filteredProducts) next.add(p.zohoId);
        return next;
      });
    }
  }, [allFilteredSelected, filteredProducts]);

  // Determine whether we are in Direct-Lookup-Fallback mode (0 active matches, showing direct Zoho matches)
  const showingFallbackLookup =
    step === "review" && search.trim().length > 0 && filteredProducts.length === 0;

  const effectiveSelectedItems = useMemo(() => {
    if (showingFallbackLookup) {
      return directLookupItems.filter((p) => selectedLookupIds.has(p.zohoId));
    }
    return products.filter((p) => selectedIds.has(p.zohoId));
  }, [showingFallbackLookup, directLookupItems, selectedLookupIds, products, selectedIds]);

  const runImport = useCallback(async () => {
    if (effectiveSelectedItems.length === 0) return;

    setStep("importing");
    setError(null);
    setImportProgress({ done: 0, total: effectiveSelectedItems.length });

    try {
      log.info("Importing selected Zoho products", {
        count: effectiveSelectedItems.length,
        preset,
      });

      const cleanItems = effectiveSelectedItems.map((p) => ({
        zohoId: p.zohoId,
        sku: p.sku && p.sku !== "—" ? p.sku : undefined,
        name: p.name,
        brandName: p.brandName || undefined,
        categoryName: p.categoryName || undefined,
        categoryId: p.categoryId || undefined,
        costPrice: p.costPrice !== undefined ? Number(p.costPrice) : undefined,
        sellingPrice: p.sellingPrice !== undefined ? Number(p.sellingPrice) : undefined,
        gstRate: p.gstRate !== undefined ? Number(p.gstRate) : undefined,
        hsnCode: p.hsnCode || undefined,
      }));

      let createdCount = 0;
      let updatedCount = 0;
      let brandsCount = 0;
      let categoriesCount = 0;

      for (let i = 0; i < cleanItems.length; i += IMPORT_BATCH_SIZE) {
        const batch = cleanItems.slice(i, i + IMPORT_BATCH_SIZE);
        const res = await apiFetch<ZohoImportApiResponse>("/api/stock/zoho-import", {
          method: "POST",
          json: { items: batch },
          timeoutMs: 180_000,
        });

        createdCount += res.created ?? res.productsCreated ?? res.createdCount ?? 0;
        updatedCount += res.updated ?? res.productsUpdated ?? res.updatedCount ?? 0;
        brandsCount += res.createdBrands ?? res.brandsCreated ?? res.newBrands ?? 0;
        categoriesCount +=
          res.createdCategories ?? res.categoriesCreated ?? res.newCategories ?? 0;

        setImportProgress({
          done: Math.min(i + batch.length, cleanItems.length),
          total: cleanItems.length,
        });
      }

      setImportResult({
        createdProducts: createdCount,
        updatedProducts: updatedCount,
        createdBrands: brandsCount,
        createdCategories: categoriesCount,
      });

      setImportProgress(null);
      setStep("success");
      onImportComplete();
    } catch (e) {
      setImportProgress(null);
      const msg = e instanceof Error ? e.message : "Failed to import selected products";
      const isDisconnected =
        msg.toLowerCase().includes("not connected") ||
        msg.toLowerCase().includes("disconnected") ||
        msg.toLowerCase().includes("integration");

      const friendlyMsg = isDisconnected
        ? "Zoho Inventory is disconnected. Please re-check connection in Settings > Integrations."
        : msg;

      log.error("Zoho import error", { message: friendlyMsg });
      setError(friendlyMsg);
      setStep("review");
    }
  }, [effectiveSelectedItems, preset, onImportComplete]);

  if (!isOpen) return null;

  const busy = step === "previewing" || step === "importing";
  const hasCachedCatalog = Boolean(cacheMeta && cacheMeta.cachedCatalogTotal > 0);

  function renderProductCard(
    p: ZohoProductItem,
    isSelected: boolean,
    onToggle: (zohoId: string) => void
  ) {
    const isZohoInactive = p.zohoStatus === "inactive";
    return (
      <div
        key={p.zohoId}
        onClick={() => onToggle(p.zohoId)}
        className={`cursor-pointer rounded-xl border p-3 transition-all ${
          isSelected
            ? "border-blue-300 bg-blue-50/40 shadow-xs"
            : isZohoInactive
              ? "border-amber-300 bg-amber-50/30 hover:border-amber-400"
              : "border-slate-200 bg-white hover:border-slate-300"
        }`}
      >
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={isSelected}
            aria-label={`Select ${p.name}`}
            onChange={() => onToggle(p.zohoId)}
            onClick={(e) => e.stopPropagation()}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                <p className="text-[11px] font-mono text-slate-500">
                  SKU: {p.sku}
                  {p.modifiedDate ? ` · Modified: ${p.modifiedDate}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isZohoInactive && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    Inactive in Zoho
                  </span>
                )}
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    p.status === "new"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-blue-50 text-blue-700 border-blue-200"
                  }`}
                >
                  {p.status === "new" ? "New Product" : "Update"}
                </span>
              </div>
            </div>

            {isZohoInactive && (
              <p className="text-[11px] text-amber-800 bg-amber-100/70 rounded px-2 py-1">
                This SKU is currently marked <strong>Inactive</strong> in Zoho Inventory. Tick the
                checkbox if you want to import it as Active into BCH Ops anyway, or activate it in
                Zoho first.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
              <span className="font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded tabular-nums">
                Selling: ₹{p.sellingPrice.toLocaleString("en-IN")}
              </span>

              {p.costPrice !== undefined && (
                <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded tabular-nums">
                  Cost: ₹{p.costPrice.toLocaleString("en-IN")}
                </span>
              )}

              {p.brandName ? (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                    p.brandIsNew
                      ? "bg-purple-50 text-purple-700 border-purple-200 font-medium"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  <Tags className="h-3 w-3 shrink-0" />
                  Brand: {p.brandName}
                  {p.brandIsNew && (
                    <span className="text-[9px] bg-purple-200/80 px-1 py-0.2 rounded font-semibold">
                      New
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-slate-400 text-[10px]">No Brand</span>
              )}

              {p.categoryName ? (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                    p.categoryIsNew
                      ? "bg-amber-50 text-amber-700 border-amber-200 font-medium"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  <Layers className="h-3 w-3 shrink-0" />
                  Category: {p.categoryName}
                  {p.categoryIsNew && (
                    <span className="text-[9px] bg-amber-200/80 px-1 py-0.2 rounded font-semibold">
                      New
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-slate-400 text-[10px]">No Category</span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4 transition-opacity"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Fetch Active Products from Zoho"
    >
      <div
        className="w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Fetch from Zoho Inventory</h2>
              <p className="text-xs text-slate-500">
                Review and sync active products, brands, and categories
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 disabled:opacity-40 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <ErrorBanner
              message={error}
              type="error"
              onRetry={step === "idle" ? () => void fetchPreview(preset) : undefined}
              onDismiss={() => setError(null)}
            />
          )}

          {/* STEP 1: Range selector chips, custom From->To dates, Quick SKU Lookup, and cache bar */}
          {(step === "idle" || step === "review") && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-700 mr-1">Sync window:</span>
                  {WINDOW_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setPreset(opt.key);
                        setDateRangeError(null);
                        if (step === "review" && opt.key !== "custom") {
                          void fetchPreview(opt.key);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        preset === opt.key
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {step === "idle" && preset !== "custom" && (
                  <Button
                    type="button"
                    onClick={() => void fetchPreview(preset)}
                    disabled={busy}
                    className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 px-3.5 shrink-0"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    Preview Active Products
                  </Button>
                )}
              </div>

              {/* Custom From -> To Date Range Row */}
              {preset === "custom" && (
                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                  <div className="flex flex-wrap items-end gap-2.5">
                    <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
                      <label
                        htmlFor={fromInputId}
                        className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"
                      >
                        <Calendar className="h-3 w-3 text-slate-400" />
                        From Date
                      </label>
                      <input
                        id={fromInputId}
                        name="fromDate"
                        type="date"
                        value={fromDate}
                        max={getTodayIstStr()}
                        aria-invalid={dateRangeError ? "true" : "false"}
                        aria-describedby={dateRangeError ? rangeErrorId : undefined}
                        onChange={(e) => {
                          setFromDate(e.target.value);
                          if (dateRangeError) setDateRangeError(null);
                        }}
                        onBlur={() => {
                          if (fromDate && toDate) {
                            setDateRangeError(validateCustomDates(fromDate, toDate));
                          }
                        }}
                        className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
                      <label
                        htmlFor={toInputId}
                        className="text-[11px] font-semibold text-slate-700 flex items-center gap-1"
                      >
                        <Calendar className="h-3 w-3 text-slate-400" />
                        To Date (End)
                      </label>
                      <input
                        id={toInputId}
                        name="toDate"
                        type="date"
                        value={toDate}
                        max={getTodayIstStr()}
                        aria-invalid={dateRangeError ? "true" : "false"}
                        aria-describedby={dateRangeError ? rangeErrorId : undefined}
                        onChange={(e) => {
                          setToDate(e.target.value);
                          if (dateRangeError) setDateRangeError(null);
                        }}
                        onBlur={() => {
                          if (fromDate && toDate) {
                            setDateRangeError(validateCustomDates(fromDate, toDate));
                          }
                        }}
                        className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void fetchPreview("custom", {
                          customFrom: fromDate,
                          customTo: toDate,
                        })
                      }
                      className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 px-3.5 shrink-0"
                    >
                      <Cloud className="h-3.5 w-3.5" />
                      {step === "review" ? "Apply Date Range" : "Preview Active Products"}
                    </Button>
                  </div>

                  {dateRangeError && (
                    <p id={rangeErrorId} className="text-xs font-medium text-red-600">
                      Error: {dateRangeError}
                    </p>
                  )}
                </div>
              )}

              {/* Direct Single-SKU / Name Lookup right from the Idle Screen */}
              {step === "idle" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (quickSkuQuery.trim()) {
                      void runDirectZohoLookup(quickSkuQuery, true);
                    }
                  }}
                  className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80"
                >
                  <label htmlFor={quickLookupInputId} className="text-xs font-semibold text-slate-700 shrink-0">
                    Or find SKU directly:
                  </label>
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      id={quickLookupInputId}
                      name="quickSkuLookup"
                      value={quickSkuQuery}
                      onChange={(e) => setQuickSkuQuery(e.target.value)}
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Enter SKU (e.g. 1387) or item name — checks Active & Inactive"
                      className="pl-8 text-xs h-8 bg-white"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={busy || !quickSkuQuery.trim()}
                    className="h-8 text-xs px-3 bg-white shrink-0"
                  >
                    Lookup in Zoho
                  </Button>
                </form>
              )}

              {/* Zero-API-Load Local Cache Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Database className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  {hasCachedCatalog ? (
                    <span>
                      <strong className="text-slate-800">
                        Local Cache ({cacheMeta!.cachedCatalogTotal.toLocaleString("en-IN")} items)
                      </strong>{" "}
                      · Updated {formatCacheTimestamp(cacheMeta?.cachedAt)} ·{" "}
                      <span className="text-emerald-700 font-semibold">
                        {cacheMeta?.apiCallsMade !== undefined
                          ? `${cacheMeta.apiCallsMade} Zoho API calls`
                          : "0 Zoho API load on filter"}
                      </span>
                    </span>
                  ) : (
                    <span>
                      First preview pulls active catalog once &amp; caches locally so date filters
                      put <strong>0 extra load</strong> on Zoho API.
                    </span>
                  )}
                </div>

                {hasCachedCatalog && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void fetchPreview(preset, { syncMode: "delta" })}
                      title="Fetch only items modified in Zoho since last cache update (1 API call)"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Sync Latest (Delta)
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void fetchPreview(preset, { syncMode: "full" })}
                      title="Rebuild full active product cache from Zoho Inventory"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Full Rebuild
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Fetching Preview Loader */}
          {step === "previewing" && (
            <div className="py-14 flex flex-col items-center justify-center text-center space-y-3">
              <div className="relative flex items-center justify-center">
                <div className="h-12 w-12 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
                <Cloud className="absolute h-5 w-5 text-blue-600" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {hasCachedCatalog
                  ? "Filtering cached Zoho catalog..."
                  : "Building initial Zoho catalog cache..."}
              </p>
              <p className="text-xs text-slate-400 max-w-sm">
                Matching items against local products, brands, and categories.
              </p>
            </div>
          )}

          {/* Importing Loader */}
          {step === "importing" && (
            <div className="py-14 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
              <p className="text-sm font-semibold text-slate-800 tabular-nums">
                {importProgress
                  ? `Importing ${importProgress.done.toLocaleString("en-IN")} / ${importProgress.total.toLocaleString("en-IN")} selected products...`
                  : `Importing ${effectiveSelectedItems.length.toLocaleString("en-IN")} selected products...`}
              </p>
              <p className="text-xs text-slate-500 max-w-sm">
                Creating missing brands and categories, updating product pricing &amp; HSN/GST, and
                saving records in safe batches. Please wait.
              </p>
            </div>
          )}

          {/* STEP 2: Review Screen */}
          {step === "review" && (
            <div className="space-y-4">
              {/* Summary Statistics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                  <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Active Found
                  </p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                    {summaryStats.totalActive.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-2.5 text-center">
                  <p className="text-[11px] font-medium text-emerald-700 uppercase tracking-wide">
                    New Products
                  </p>
                  <p className="text-lg font-bold text-emerald-800 mt-0.5 tabular-nums">
                    {summaryStats.newProducts.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-2.5 text-center">
                  <p className="text-[11px] font-medium text-blue-700 uppercase tracking-wide">
                    To Update
                  </p>
                  <p className="text-lg font-bold text-blue-800 mt-0.5 tabular-nums">
                    {summaryStats.existingProducts.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="bg-purple-50/70 border border-purple-200 rounded-lg p-2.5 text-center">
                  <p className="text-[11px] font-medium text-purple-700 uppercase tracking-wide">
                    New Brands
                  </p>
                  <p className="text-lg font-bold text-purple-800 mt-0.5 tabular-nums">
                    {summaryStats.newBrands.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-amber-50/70 border border-amber-200 rounded-lg p-2.5 text-center">
                  <p className="text-[11px] font-medium text-amber-700 uppercase tracking-wide">
                    New Categories
                  </p>
                  <p className="text-lg font-bold text-amber-800 mt-0.5 tabular-nums">
                    {summaryStats.newCategories.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Filter & Selection Control Bar */}
              <search className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
                <div className="relative flex-1">
                  <label htmlFor={searchInputId} className="sr-only">
                    Search previewed products
                  </label>
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <Input
                    id={searchInputId}
                    name="productSearch"
                    placeholder="Search by name, SKU (e.g. 1387), brand, category..."
                    value={search}
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setVisibleCount(PAGE_RENDER_SIZE);
                    }}
                    className="pl-8 text-xs h-8"
                  />
                  {search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {!showingFallbackLookup && (
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-xs text-slate-500 font-medium tabular-nums">
                      {selectedIds.size} of {products.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors"
                    >
                      {allFilteredSelected ? (
                        <>
                          <CheckSquare className="h-3.5 w-3.5" />
                          Deselect All
                        </>
                      ) : (
                        <>
                          <Square className="h-3.5 w-3.5" />
                          Select All
                        </>
                      )}
                    </button>
                  </div>
                )}
              </search>

              {/* Scrollable list of product cards (windowed to PAGE_RENDER_SIZE for instant 5,600+ item rendering) */}
              <div
                className="space-y-2 max-h-[44vh] overflow-y-auto pr-1"
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (
                    el.scrollHeight - el.scrollTop - el.clientHeight < 220 &&
                    visibleCount < filteredProducts.length
                  ) {
                    setVisibleCount((prev) =>
                      Math.min(prev + PAGE_RENDER_SIZE, filteredProducts.length)
                    );
                  }
                }}
              >
                {filteredProducts.length === 0 ? (
                  <div className="space-y-3">
                    {lookupLoading ? (
                      <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                        <span>
                          Not in active cache — checking Zoho Inventory directly (incl. Inactive)
                          for <strong>&ldquo;{search.trim()}&rdquo;</strong>...
                        </span>
                      </div>
                    ) : directLookupItems.length > 0 ? (
                      <div className="space-y-2.5">
                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-900">
                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold">
                              {`Found ${directLookupItems.length} ${directLookupItems.length === 1 ? "match" : "matches"} directly in Zoho Inventory for \u201c${lookupSearchedFor}\u201d`}
                            </p>
                            <p className="text-[11px] text-amber-800 mt-0.5">
                              Items marked <strong>Inactive in Zoho</strong> were excluded from the
                              Active list. Tick any item below if you want to import ONLY that item
                              into BCH Ops.
                            </p>
                          </div>
                        </div>
                        {directLookupItems.map((p) =>
                          renderProductCard(
                            p,
                            selectedLookupIds.has(p.zohoId),
                            toggleLookupProduct
                          )
                        )}
                      </div>
                    ) : (
                      <div className="py-8 px-4 text-center space-y-2.5 bg-slate-50 rounded-xl border border-slate-200">
                        <p className="text-slate-500 text-xs">
                          No Zoho products (Active or Inactive) matched{" "}
                          {search.trim() ? (
                            <strong>&ldquo;{search.trim()}&rdquo;</strong>
                          ) : (
                            "this date window"
                          )}
                          .
                        </p>
                        {search.trim() && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void runDirectZohoLookup(search, false)}
                            className="h-8 text-xs bg-white"
                          >
                            <Search className="h-3.5 w-3.5 mr-1.5" />
                            Search &ldquo;{search.trim()}&rdquo; Again in Zoho (incl. Inactive)
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    {displayedProducts.map((p) =>
                      renderProductCard(p, selectedIds.has(p.zohoId), toggleProduct)
                    )}

                    {visibleCount < filteredProducts.length && (
                      <div className="pt-2 pb-1 flex flex-col items-center gap-1.5">
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Showing {displayedProducts.length.toLocaleString("en-IN")} of{" "}
                          {filteredProducts.length.toLocaleString("en-IN")} matched products (all{" "}
                          {selectedIds.size.toLocaleString("en-IN")} selected will import)
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleCount((prev) =>
                              Math.min(prev + PAGE_RENDER_SIZE * 2, filteredProducts.length)
                            )
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                        >
                          Show More Products
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: Success Summary Screen */}
          {step === "success" && importResult && (
            <div className="py-6 space-y-6">
              <div className="flex flex-col items-center justify-center text-center space-y-2">
                <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Import Completed Successfully
                </h3>
                <p className="text-xs text-slate-500 max-w-sm">
                  The selected products have been synced into your local stock catalog.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="text-center">
                  <p className="text-xs text-slate-500 font-medium">Products Created</p>
                  <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {importResult.createdProducts}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-500 font-medium">Products Updated</p>
                  <p className="text-xl font-bold text-blue-700 mt-1 tabular-nums">
                    {importResult.updatedProducts}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-500 font-medium">Brands Created</p>
                  <p className="text-xl font-bold text-purple-700 mt-1 tabular-nums">
                    {importResult.createdBrands}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-500 font-medium">Categories Created</p>
                  <p className="text-xl font-bold text-amber-700 mt-1 tabular-nums">
                    {importResult.createdCategories}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-200 px-5 py-3.5 bg-slate-50/80 flex items-center justify-between shrink-0">
          {step === "review" && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={busy}
                className="text-xs h-9"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void runImport()}
                disabled={busy || effectiveSelectedItems.length === 0}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-9 px-4 font-semibold shadow-xs"
              >
                Import Selected ({effectiveSelectedItems.length})
              </Button>
            </>
          )}

          {step === "idle" && (
            <div className="w-full flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="text-xs h-9"
              >
                Close
              </Button>
            </div>
          )}

          {step === "success" && (
            <div className="w-full flex justify-end">
              <Button
                type="button"
                onClick={handleClose}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-9 px-6 font-semibold"
              >
                Done
              </Button>
            </div>
          )}

          {busy && (
            <div className="w-full flex justify-center py-1">
              <span className="text-xs text-slate-500 flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Working with Zoho Inventory...
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
