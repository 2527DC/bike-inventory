"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Package, Loader2, Store, Boxes, IndianRupee } from "lucide-react";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { LocationCard, formatINR, type LocationCardData } from "../_components/location-card";

const log = createLogger("stock:by-store");

/**
 * Stock by Store — one card per store, each the sum of that store's warehouses, with the
 * per-warehouse split printed under the units. Tapping a store opens the existing
 * /stock/by-location/<STORE_CODE> drill-in, which already resolves a store and sums it.
 * Plan 0909-stock-store-and-warehouse-scoping, Part B (R4).
 */
export default function StockByStorePage() {
  const [stores, setStores] = useState<LocationCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await apiTry<{ locations: LocationCardData[] }>("/api/stock/by-store");
      if (cancelled) return;
      if (res.data) {
        setStores(res.data.locations);
      } else {
        log.error("stock by store failed to load", { reason: res.error, status: res.status });
        setError(res.error);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const totalStock = stores.reduce((s, l) => s + l.totalStock, 0);
  const totalValue = stores.reduce((s, l) => s + l.totalValue, 0);

  return (
    <div className="space-y-4 pb-6">
      <WorkbenchHeader
        eyebrow="Stock & Inventory"
        title="Stock by store"
        backHref="/stock"
        backLabel="Stock & inventory"
        subtitle="Aggregate inventory across retail branches and their attached warehouses."
      />

      {/* Unified Segmented Inventory Views */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Inventory views"
          className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/80 text-xs max-w-full overflow-x-auto"
        >
          <Link
            href="/stock"
            className="min-h-[40px] lg:min-h-0 inline-flex items-center px-2.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap transition-colors focus-ring"
          >
            Products
          </Link>
          <Link
            href="/stock/by-bin"
            className="min-h-[40px] lg:min-h-0 inline-flex items-center px-2.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap transition-colors focus-ring"
          >
            By location
          </Link>
          <span
            aria-current="page"
            className="min-h-[40px] lg:min-h-0 inline-flex items-center px-2.5 py-1.5 rounded-md bg-white text-slate-900 font-semibold shadow-2xs ring-1 ring-slate-200/80 whitespace-nowrap"
          >
            By store
          </span>
          <Link
            href="/stock/condition"
            className="min-h-[40px] lg:min-h-0 inline-flex items-center px-2.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap transition-colors focus-ring"
          >
            Condition
          </Link>
        </nav>
      </div>

      {!loading && !error && stores.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <KpiTile
            label="Active Stores"
            value={stores.length.toLocaleString("en-IN")}
            hint="Retail branches"
            icon={<Store className="h-4 w-4" />}
          />
          <KpiTile
            label="Total Units"
            value={totalStock.toLocaleString("en-IN")}
            hint="Sum across warehouses"
            icon={<Boxes className="h-4 w-4" />}
          />
          <KpiTile
            label="Stock Value"
            value={formatINR(totalValue)}
            hint="Book valuation"
            icon={<IndianRupee className="h-4 w-4" />}
            tone="info"
            className="col-span-2 sm:col-span-1"
          />
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 gap-2 rounded-lg border border-slate-200 bg-white">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" aria-hidden="true" />
          <span className="text-sm text-slate-500">Loading stores…</span>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50/60 p-6 text-center" role="alert">
          <p className="text-sm font-medium text-red-700">{error}</p>
        </div>
      ) : stores.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white py-12 text-center">
          <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-500">No stores</p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {stores.map((store) => (
              <LocationCard key={store.key} loc={store} href={`/stock/by-location/${store.key}`} />
            ))}
          </div>
          <p className="text-[11px] text-slate-500 text-center pt-1">
            A store&apos;s number is the sum of its locations. Open By location to see each one.
          </p>
        </div>
      )}
    </div>
  );
}
