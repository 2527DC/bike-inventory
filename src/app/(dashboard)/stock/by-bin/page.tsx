"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Package, Loader2, ChevronDown, Barcode, Boxes, IndianRupee } from "lucide-react";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { LocationCard, formatINR, type LocationCardData } from "../_components/location-card";

const log = createLogger("stock:by-bin");

/** One product in one bin holding more than the live units of it there (plan 1410, Q2). */
interface UncodedLine {
  productId: string;
  productName: string;
  sku: string;
  binId: string;
  binCode: string;
  binQty: number;
  liveUnits: number;
  withoutCodes: number;
}

interface LocationStock extends LocationCardData {
  site: "BCH" | "BCC";
  /** Units in this warehouse's bins with no unit code, and over how many product-bin lines. */
  withoutCodes: number;
  withoutCodesLines: number;
  /** The largest of those lines — the API sends at most 100 per warehouse. */
  withoutCodesTop: UncodedLine[];
}

const SITE_NAMES: Record<string, string> = {
  BCH: "Bharath Cycle Hub",
  BCC: "Bharath Cycle Centre",
};

const n = (v: number) => v.toLocaleString("en-IN");

export default function StockByLocationPage() {
  const [locations, setLocations] = useState<LocationStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Which warehouses' "without codes" lists are open. Closed by default: a godown imported
  // before unit codes existed can list a hundred lines.
  const [openUncoded, setOpenUncoded] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await apiTry<{ locations?: LocationStock[] }>("/api/stock/by-bin");
      if (cancelled) return;
      if (res.data) {
        const locs = res.data.locations ?? [];
        setLocations(locs);
        log.debug("stock by location loaded", {
          locations: locs.length,
          withUncoded: locs.filter((l) => (l.withoutCodes ?? 0) > 0).length,
        });
      } else {
        log.error("stock by location failed to load", { reason: res.error, status: res.status });
        setError(res.error);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  function toggleUncoded(key: string) {
    setOpenUncoded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      log.debug("without-codes list toggled", { location: key, open: next.has(key) });
      return next;
    });
  }

  const totalStock = locations.reduce((s, l) => s + l.totalStock, 0);
  const totalValue = locations.reduce((s, l) => s + l.totalValue, 0);
  const totalWithoutCodes = locations.reduce((s, l) => s + (l.withoutCodes ?? 0), 0);
  const uncodedLocations = locations.filter((l) => (l.withoutCodes ?? 0) > 0);

  // Group locations by site, preserving order.
  const sites: { site: string; locs: LocationStock[] }[] = [];
  for (const loc of locations) {
    let group = sites.find((s) => s.site === loc.site);
    if (!group) { group = { site: loc.site, locs: [] }; sites.push(group); }
    group.locs.push(loc);
  }

  return (
    <div className="space-y-4 pb-6">
      <WorkbenchHeader
        eyebrow="Stock & Inventory"
        title="Stock by location"
        backHref="/stock"
        backLabel="Stock & inventory"
        subtitle="Warehouse floor and godown stock breakdown across all sites."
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
          <span
            aria-current="page"
            className="min-h-[40px] lg:min-h-0 inline-flex items-center px-2.5 py-1.5 rounded-md bg-white text-slate-900 font-semibold shadow-2xs ring-1 ring-slate-200/80 whitespace-nowrap"
          >
            By location
          </span>
          <Link
            href="/stock/by-store"
            className="min-h-[40px] lg:min-h-0 inline-flex items-center px-2.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap transition-colors focus-ring"
          >
            By store
          </Link>
          <Link
            href="/stock/condition"
            className="min-h-[40px] lg:min-h-0 inline-flex items-center px-2.5 py-1.5 rounded-md text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap transition-colors focus-ring"
          >
            Condition
          </Link>
        </nav>
      </div>

      {!loading && !error && locations.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <KpiTile
            label="Total Units"
            value={n(totalStock)}
            hint={`${locations.length} active locations`}
            icon={<Boxes className="h-4 w-4" />}
          />
          <KpiTile
            label="Stock Value"
            value={formatINR(totalValue)}
            hint="Book valuation"
            icon={<IndianRupee className="h-4 w-4" />}
            tone="info"
          />
          <KpiTile
            label="Without Unit Codes"
            value={n(totalWithoutCodes)}
            hint={totalWithoutCodes > 0 ? "Assign via bin audit" : "All stocked units coded"}
            icon={<Barcode className="h-4 w-4" />}
            tone={totalWithoutCodes > 0 ? "warning" : "success"}
            className="col-span-2 sm:col-span-1"
          />
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 gap-2 rounded-lg border border-slate-200 bg-white">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" aria-hidden="true" />
          <span className="text-sm text-slate-500">Loading locations…</span>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50/60 p-6 text-center" role="alert">
          <p className="text-sm font-medium text-red-700">{error}</p>
        </div>
      ) : locations.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white py-12 text-center">
          <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-500">No stock data</p>
        </div>
      ) : (
        <div className="space-y-5">
          {sites.map((group) => (
            <section key={group.site} aria-label={SITE_NAMES[group.site] || group.site}>
              <h2 className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.06em] mb-2">
                {SITE_NAMES[group.site] || group.site}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {group.locs.map((loc) => (
                  <div key={loc.key}>
                    <LocationCard loc={loc} href={`/stock/by-location/${loc.key}`} />
                    {(loc.withoutCodes ?? 0) > 0 && (
                      <p className="mt-1 px-1 text-[11px] font-medium text-amber-700 tabular-nums">
                        {n(loc.withoutCodes)} without codes — listed below
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}

          {/* Stock without unit codes, per product per bin (plan 1410-stock-quick-add, Q2). A
              product with no codes keeps the typed-in bin count, so its items are on the shelf
              but cannot be scanned. A stock audit of the bin gives every one a code. */}
          {uncodedLocations.length > 0 && (
            <section aria-labelledby="uncoded-heading" className="space-y-2.5">
              <div>
                <h2 id="uncoded-heading" className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Barcode className="h-4 w-4 text-amber-600" aria-hidden="true" /> Stock without unit codes
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Counted into a bin without unit codes — typed in before codes existed, or added on
                  Stock for a product that has none yet. A stock audit of the bin gives every item a code.
                </p>
              </div>

              {uncodedLocations.map((loc) => {
                const open = openUncoded.has(loc.key);
                const listId = `uncoded-${loc.key}`;
                const top = loc.withoutCodesTop ?? [];
                return (
                  <div key={loc.key} className="rounded-lg border border-slate-200 border-l-4 border-l-amber-500 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleUncoded(loc.key)}
                      aria-expanded={open}
                      aria-controls={listId}
                      className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-slate-50/70 transition-colors focus-ring"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900 truncate">{loc.label}</span>
                        <span className="block text-[11px] text-slate-500 tabular-nums">
                          {n(loc.withoutCodes)} without codes in {n(loc.withoutCodesLines)} product
                          {loc.withoutCodesLines === 1 ? "" : "s"} by bin
                        </span>
                      </span>
                      <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
                    </button>

                    {open && (
                      <div id={listId} className="border-t border-slate-200">
                        <ul className="divide-y divide-slate-100">
                          {top.map((line) => (
                            <li key={`${line.binId}:${line.productId}`}>
                              <Link
                                href={`/stock/${line.productId}`}
                                className="flex items-start justify-between gap-3 px-3.5 py-2.5 min-h-[44px] hover:bg-slate-50 transition-colors focus-ring"
                              >
                                <span className="min-w-0">
                                  <span className="block text-sm font-medium text-slate-900 line-clamp-2 break-words" title={line.productName}>
                                    {line.productName}
                                  </span>
                                  <span className="mt-0.5 inline-flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 tabular-nums">
                                    <span className="font-mono text-slate-600">{line.sku}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                                      {line.binCode}
                                    </span>
                                  </span>
                                </span>
                                <span className="shrink-0 text-right tabular-nums">
                                  <span className="block text-sm font-semibold text-amber-700">
                                    {n(line.withoutCodes)} without codes
                                  </span>
                                  {line.liveUnits > 0 && (
                                    <span className="block text-[11px] text-slate-500">
                                      of {n(line.binQty)} in bin · {n(line.liveUnits)} coded
                                    </span>
                                  )}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                        {loc.withoutCodesLines > top.length && (
                          <p className="px-3.5 py-2 text-[11px] text-slate-500 bg-slate-50 border-t border-slate-200 tabular-nums">
                            Showing the {n(top.length)} largest of {n(loc.withoutCodesLines)}.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          <p className="text-[11px] text-slate-500 text-center pt-1">
            Move stock between locations using Transfers. Counts set each location&apos;s true quantity.
            A floor that reads 0 has not been counted yet.
          </p>
        </div>
      )}
    </div>
  );
}
