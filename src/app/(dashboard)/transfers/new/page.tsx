"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, Plus, Minus, X, Loader2 } from "lucide-react";
import { ActionConfirmation } from "@/components/ui/action-confirmation";
import { SkeletonList } from "@/components/ui/skeleton";
import { LocationIconBox, LocationPicker, isShowroomLocation, locationKindLabel } from "@/components/ui/location-badge";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("transfers:request-stock");

interface WarehouseOption {
  id: string;
  name: string;
  kind: "FLOOR" | "GODOWN";
}

interface WorkspaceInit {
  pinnedWarehouseId: string | null;
  activeWarehouse: WarehouseOption | null;
  warehouses: WarehouseOption[];
}

interface ProductHit {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
}

interface RequestedLine {
  product: ProductHit;
  quantity: number;
}

interface CreatedRequest {
  id: string;
  orderNo: string;
  fromName: string;
  toName: string;
  units: number;
}

export default function RequestStockPage() {
  const router = useRouter();

  const [init, setInit] = useState<WorkspaceInit | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);

  // Only used when the logged-in user has no pinned warehouse (e.g. Admin / Store Manager)
  const [toWarehouseId, setToWarehouseId] = useState("");
  const [fromWarehouseId, setFromWarehouseId] = useState("");

  const [search, setSearch] = useState("");
  const [results, setResults] = useState<ProductHit[]>([]);
  const [searching, setSearching] = useState(false);

  const [lines, setLines] = useState<RequestedLine[]>([]);
  const [availability, setAvailability] = useState<Record<string, number>>({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{
    referenceId: string;
    fromName: string;
    toName: string;
    units: number;
  } | null>(null);

  // 1. Load user's pinned location + active warehouse list
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await apiTry<WorkspaceInit>("/api/transfer-orders/workspace");
      if (cancelled) return;
      if (res.data) {
        setInit(res.data);
        const defaultTo = res.data.pinnedWarehouseId ?? res.data.activeWarehouse?.id ?? res.data.warehouses[0]?.id ?? "";
        setToWarehouseId(defaultTo);
        const firstOther = res.data.warehouses.find((w) => w.id !== defaultTo);
        if (firstOther) setFromWarehouseId(firstOther.id);
      } else if (res.error) {
        setError(res.error);
      }
      setLoadingInit(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Debounced product search
  useEffect(() => {
    if (search.trim().length < 1) return;
    const timer = setTimeout(async () => {
      setSearching(true);
      const res = await apiTry<ProductHit[]>(
        `/api/products?search=${encodeURIComponent(search.trim())}&limit=10`
      );
      if (res.error) log.warn("product search failed", { error: res.error });
      setResults(res.data ?? []);
      setSearching(false);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  // 3. Fetch live source-warehouse availability whenever Bring From or product list changes
  const productKey = lines.map((l) => l.product.id).join(",");
  useEffect(() => {
    if (!fromWarehouseId || lines.length === 0) return;
    let cancelled = false;
    (async () => {
      const productIds = lines.map((l) => l.product.id);
      const res = await apiTry<Record<string, number>>("/api/transfer-orders/workspace", {
        method: "POST",
        json: { action: "availability", fromWarehouseId, productIds },
      });
      if (!cancelled && res.data) {
        setAvailability(res.data);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromWarehouseId, productKey]);

  const effectiveToId = init?.pinnedWarehouseId ?? toWarehouseId;
  const bringFromOptions = (init?.warehouses ?? []).filter((w) => w.id !== effectiveToId);
  const effectiveFromId = bringFromOptions.some((w) => w.id === fromWarehouseId)
    ? fromWarehouseId
    : bringFromOptions[0]?.id ?? "";
  const selectedFromWh = bringFromOptions.find((w) => w.id === effectiveFromId) ?? null;

  const visibleResults = search.trim().length >= 1 ? results : [];
  const totalUnits = lines.reduce((s, l) => s + l.quantity, 0);
  const canSubmit = Boolean(effectiveToId && effectiveFromId && lines.length > 0 && !submitting);

  function addProduct(product: ProductHit) {
    setLines((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        return prev.map((l) =>
          l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setSearch("");
    setResults([]);
  }

  function changeQty(productId: string, delta: number) {
    setLines((prev) =>
      prev.map((l) =>
        l.product.id === productId
          ? { ...l, quantity: Math.max(1, Math.min(999, l.quantity + delta)) }
          : l
      )
    );
  }

  function removeLine(productId: string) {
    setLines((prev) => prev.filter((l) => l.product.id !== productId));
  }

  async function submitRequest() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");

    const res = await apiTry<CreatedRequest>("/api/transfer-orders/request", {
      method: "POST",
      json: {
        fromWarehouseId: effectiveFromId,
        ...(!init?.pinnedWarehouseId ? { toWarehouseId: effectiveToId } : {}),
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      },
    });
    setSubmitting(false);

    if (res.error || !res.data) {
      setError(res.error ?? "Could not send stock request");
      return;
    }

    log.info("stock request sent", { orderNo: res.data.orderNo });
    setReceipt({
      referenceId: res.data.orderNo,
      fromName: res.data.fromName,
      toName: res.data.toName,
      units: res.data.units,
    });
  }

  if (loadingInit) {
    return (
      <div className="max-w-xl mx-auto py-3">
        <SkeletonList count={3} type="card" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-5 pb-40">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        <Link
          href="/transfers"
          aria-label="Back to Stock Transfers"
          className="h-10 w-10 -ml-2 rounded-lg inline-flex items-center justify-center text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
        <h1 className="text-lg font-semibold tracking-tight text-slate-900">
          Request Stock
        </h1>
      </div>

      {/* Only shown for unpinned Admin / Manager accounts whose login has no fixed location */}
      {init && !init.pinnedWarehouseId && init.warehouses.length > 0 && (
        <div className="space-y-1.5">
          <label
            htmlFor="request-for-select"
            className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500"
          >
            Requesting For Location
          </label>
          <LocationPicker
            id="request-for-select"
            label="Requesting For Location"
            value={effectiveToId}
            options={init.warehouses}
            onChange={(nextTo) => {
              setToWarehouseId(nextTo);
              if (fromWarehouseId === nextTo) {
                const alt = init.warehouses.find((w) => w.id !== nextTo);
                setFromWarehouseId(alt?.id ?? "");
              }
            }}
          />
        </div>
      )}

      {/* Section 1: BRING FROM (Large 64px Selectable Radio Tiles with Showroom vs Warehouse Icons) */}
      <section className="space-y-2">
        <span
          id="bring-from-heading"
          className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500"
        >
          Bring From
        </span>

        <div role="radiogroup" aria-labelledby="bring-from-heading" className="space-y-2">
          {bringFromOptions.map((wh) => {
            const selected = wh.id === effectiveFromId;
            return (
              <button
                key={wh.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setFromWarehouseId(wh.id)}
                className={`w-full min-h-[68px] rounded-xl bg-white px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  selected
                    ? "border-2 border-slate-900"
                    : "border border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <LocationIconBox kind={wh.kind} size="md" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-slate-900 truncate">{wh.name}</p>
                    <p className={`text-xs font-medium mt-0.5 ${isShowroomLocation(wh.kind) ? "text-[#185ad8]" : "text-amber-700"}`}>
                      {locationKindLabel(wh.kind)}
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 ${
                    selected ? "border-2 border-slate-900" : "border border-slate-300"
                  }`}
                >
                  {selected && <span className="h-2.5 w-2.5 rounded-full bg-slate-900" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: PRODUCTS Search + Stepper Cards */}
      <section className="space-y-3">
        <label
          htmlFor="request-product-search"
          className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-500"
        >
          Products
        </label>

        <search aria-label="Search product or SKU" className="relative">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="request-product-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Search product or SKU"
            className="w-full h-12 pl-10 pr-10 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
          />
          {searching && (
            <Loader2
              className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 animate-spin"
              aria-hidden="true"
            />
          )}

          {visibleResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 z-30 mt-1 rounded-xl border border-slate-300 bg-white max-h-64 overflow-y-auto divide-y divide-slate-100 shadow-lg">
              {visibleResults.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addProduct(p)}
                  className="w-full min-h-[52px] px-4 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-[#F8FAFC] active:bg-slate-100 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{p.name}</p>
                    <p className="font-mono text-xs text-slate-500 tabular-nums">{p.sku}</p>
                  </div>
                  <span className="h-8 w-8 rounded-lg bg-[#F1F5F9] flex items-center justify-center text-slate-900 shrink-0">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </search>

        {/* Added Product Cards with 44px Minus/Plus Steppers */}
        {lines.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white py-8 px-4 text-center text-xs text-slate-500">
            Search and tap a product above to add how many you need.
          </div>
        ) : (
          <div className="space-y-2.5">
            {lines.map(({ product, quantity }) => {
              const avail = availability[product.id];
              return (
                <div
                  key={product.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-slate-900 break-words">
                        {product.name}
                      </p>
                      <p className="font-mono text-xs text-slate-500 mt-0.5">{product.sku}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${product.name}`}
                      onClick={() => removeLine(product.id)}
                      className="h-9 w-9 -mr-1.5 -mt-1.5 rounded-lg inline-flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-900 shrink-0 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-600 tabular-nums">
                      {avail !== undefined && selectedFromWh
                        ? `${avail} available at ${selectedFromWh.name}`
                        : `Total stock: ${product.currentStock}`}
                    </span>

                    <div className="inline-flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${product.name}`}
                        disabled={quantity <= 1}
                        onClick={() => changeQty(product.id, -1)}
                        className="h-11 w-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 inline-flex items-center justify-center text-slate-900 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="min-w-[32px] text-center font-mono text-base font-semibold text-slate-900 tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${product.name}`}
                        onClick={() => changeQty(product.id, 1)}
                        className="h-11 w-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 inline-flex items-center justify-center text-slate-900 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs font-medium text-[#BE123C]"
        >
          {error}
        </div>
      )}

      {/* Sticky Bottom Summary + Send Request CTA */}
      <div className="fixed above-nav left-0 right-0 z-40 border-t border-slate-200 bg-white px-4 py-3 pb-safe">
        <div className="max-w-xl mx-auto space-y-2">
          <p className="text-xs text-slate-600 tabular-nums">
            {lines.length} {lines.length === 1 ? "product" : "products"} · {totalUnits}{" "}
            {totalUnits === 1 ? "unit" : "units"}
            {selectedFromWh ? ` from ${selectedFromWh.name}` : ""}
          </p>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void submitRequest()}
            className="w-full h-12 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Sending Request...</span>
              </>
            ) : (
              <span>Send Request</span>
            )}
          </button>
        </div>
      </div>

      <ActionConfirmation
        open={!!receipt}
        onClose={() => {
          setReceipt(null);
          router.push("/transfers");
        }}
        type="success"
        title="Stock Request Sent"
        referenceId={receipt?.referenceId || ""}
        items={
          receipt
            ? [
                { label: "Bring From", value: receipt.fromName },
                { label: "For", value: receipt.toName },
                { label: "Requested", value: `${receipt.units} unit(s)` },
              ]
            : undefined
        }
        details={`${receipt?.fromName ?? "Source"} now sees this request in their To Send queue.`}
      />
    </div>
  );
}
