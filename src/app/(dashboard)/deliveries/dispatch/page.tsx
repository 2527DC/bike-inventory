"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Truck, CheckCircle2, Loader2, MapPin, Navigation, AlertTriangle } from "lucide-react";
import { ActionConfirmation } from "@/components/ui/action-confirmation";
import { KpiTile } from "@/components/ui/workbench";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("deliveries:batch-dispatch");

interface ScheduledDelivery {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerPhone: string | null;
  customerArea: string | null;
  customerAddress: string | null;
  customerPincode: string | null;
  scheduledDate: string | null;
  invoiceAmount: number;
  lineItems: Array<{ name: string; quantity: number }> | null;
  mapsLink: string | null;
}

function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

// ─── Pincode coordinates (lat, lng) for Bangalore pincodes ──────────────────
// Source: approximate centroid of each postal area
// BCH is at 560064 — Yelahanka New Town: 13.1007, 77.5963
const BCH_COORDS: [number, number] = [13.1007, 77.5963];
const BCH_ADDRESS = "Yelahanka New Town, Bangalore 560064";

const PINCODE_COORDS: Record<string, [number, number]> = {
  "560064": [13.1007, 77.5963], // Yelahanka New Town (BCH)
  "560063": [13.0986, 77.5851], // Yelahanka Old Town
  "560065": [13.1146, 77.6169], // Jakkur
  "560062": [13.2421, 77.7116], // Devanahalli / Airport
  "560106": [13.0735, 77.6269], // Thanisandra north
  "560094": [13.0269, 77.5729], // Sanjay Nagar
  "560024": [13.0220, 77.5936], // RT Nagar
  "560032": [13.0452, 77.5976], // Hebbal
  "560045": [13.0060, 77.6474], // Banaswadi
  "560107": [13.0271, 77.6596], // Horamavu
  "560013": [13.0302, 77.5481], // Mathikere
  "560037": [13.0474, 77.5307], // Jalahalli
  "560019": [13.0070, 77.5213], // Nandini Layout
  "560020": [13.0283, 77.5098], // Peenya
  "560092": [13.0120, 77.5511], // Mahalakshmipuram
  "560043": [13.0296, 77.6466], // HBR Layout
  "560052": [13.0143, 77.6413], // Kammanahalli
  "560003": [12.9898, 77.5565], // Rajajinagar
  "560010": [12.9938, 77.5421], // Rajajinagar west
  "560004": [13.0063, 77.5737], // Malleshwaram
  "560015": [12.9978, 77.5699], // Malleshwaram
  "560016": [13.0080, 77.5815], // Sadashivanagar
  "560021": [13.0475, 77.5553], // Bangalore North
  "560007": [12.9872, 77.6119], // Benson Town / Fraser Town
  "560008": [12.9791, 77.5993], // Shivajinagar
  "560002": [12.9747, 77.6009], // Shivajinagar
  "560009": [12.9771, 77.6206], // Ulsoor
  "560034": [13.0114, 77.6540], // CV Raman Nagar
  "560038": [12.9784, 77.6408], // Indiranagar
  "560046": [12.9247, 77.6019], // Bannerghatta Road north
  "560001": [12.9716, 77.5946], // MG Road
  "560006": [12.9852, 77.5461], // Rajajinagar far
  "560017": [12.9867, 77.5403], // Rajajinagar
  "560005": [12.9421, 77.5765], // Basavangudi
  "560011": [12.9298, 77.5832], // Jayanagar
  "560012": [12.9266, 77.5930], // Jayanagar
  "560025": [12.9239, 77.5869], // Jayanagar
  "560029": [12.9514, 77.5848], // Lalbagh
  "560041": [12.9700, 77.5213], // Vijayanagar
  "560026": [12.9352, 77.6245], // Koramangala
  "560027": [12.9279, 77.6304], // Koramangala
  "560072": [12.9601, 77.6446], // Domlur
  "560071": [12.9600, 77.6041], // Richmond Town
  "560076": [12.9698, 77.7499], // Whitefield
  "560048": [12.9566, 77.6978], // KR Puram / Marathahalli
  "560078": [12.9304, 77.6784], // Bellandur
  "560083": [12.9493, 77.7010], // Marathahalli
  "560059": [12.9063, 77.5913], // JP Nagar
  "560068": [12.9168, 77.6101], // BTM Layout
  "560070": [12.8601, 77.6010], // Bannerghatta
  "560100": [12.8540, 77.6054], // Bannerghatta Road far
  "560061": [12.8534, 77.5965], // Anjanapura
  "560066": [12.8416, 77.6602], // Electronic City
  "560105": [12.8360, 77.6760], // Electronic City Phase 2
  "560067": [12.9088, 77.4878], // Kengeri
  "560060": [12.9360, 77.5019], // Nayandahalli
  "560085": [12.9618, 77.5150], // Vijayanagar outer
  "560056": [12.9527, 77.5071], // Mysuru Road
  "560033": [13.0226, 77.4975], // Tumkur Road / Peenya far
  "560098": [12.9411, 77.7581], // Varthur / Whitefield far
};

// Haversine straight-line distance in km between two [lat, lng] points
function haversineKm([lat1, lon1]: [number, number], [lat2, lon2]: [number, number]): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getPincodeCoords(pincode: string | null): [number, number] | null {
  if (!pincode) return null;
  return PINCODE_COORDS[pincode.trim()] ?? null;
}

// Nearest-neighbour TSP: from BCH, always go to the closest unvisited stop next.
// Deliveries with unknown pincode are appended at the end in original order.
function sortByRoute(deliveries: ScheduledDelivery[]): ScheduledDelivery[] {
  const known = deliveries.filter((d) => getPincodeCoords(d.customerPincode) !== null);
  const unknown = deliveries.filter((d) => getPincodeCoords(d.customerPincode) === null);

  const unvisited = [...known];
  const route: ScheduledDelivery[] = [];
  let current: [number, number] = BCH_COORDS;

  while (unvisited.length > 0) {
    let nearestIdx = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < unvisited.length; i++) {
      const coords = getPincodeCoords(unvisited[i].customerPincode)!;
      const dist = haversineKm(current, coords);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = i;
      }
    }
    const next = unvisited.splice(nearestIdx, 1)[0];
    route.push(next);
    current = getPincodeCoords(next.customerPincode)!;
  }

  return [...route, ...unknown];
}

// Total estimated straight-line distance for the route (BCH → stop1 → stop2 → ... → last)
function totalRouteKm(sorted: ScheduledDelivery[]): number {
  let total = 0;
  let prev: [number, number] = BCH_COORDS;
  for (const d of sorted) {
    const coords = getPincodeCoords(d.customerPincode);
    if (coords) {
      total += haversineKm(prev, coords);
      prev = coords;
    }
  }
  return Math.round(total);
}

// Build Google Maps multi-stop direction URL (addresses as waypoints)
function buildMapsUrl(sorted: ScheduledDelivery[]): string {
  const stops = sorted
    .map((d) => {
      const addr = d.customerAddress || "";
      const pin = d.customerPincode ? `, Bangalore ${d.customerPincode}` : ", Bangalore";
      return encodeURIComponent((addr + pin).trim());
    })
    .filter(Boolean);
  const origin = encodeURIComponent(BCH_ADDRESS);
  return `https://www.google.com/maps/dir/${origin}/${stops.join("/")}`;
}

export default function DispatchPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>}>
      <DispatchPageContent />
    </Suspense>
  );
}

function DispatchPageContent() {
  const searchParams = useSearchParams();
  const initialSelectId = searchParams.get("select") || "";
  const [deliveries, setDeliveries] = useState<ScheduledDelivery[]>([]);
  const [outDeliveries, setOutDeliveries] = useState<ScheduledDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(() => (initialSelectId ? new Set([initialSelectId]) : new Set()));
  const [selectedOut, setSelectedOut] = useState<Set<string>>(new Set());
  const [dispatching, setDispatching] = useState(false);
  const [delivering, setDelivering] = useState(false);
  // Screenshot receipt shown after dispatch (WhatsApp verification gate)
  const [receipt, setReceipt] = useState<{ referenceId: string; items: Array<{ label: string; value: string }> } | null>(null);
  const [actionError, setActionError] = useState("");
  const [tab, setTab] = useState<"dispatch" | "return">("dispatch");
  const [routeMode, setRouteMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [schedRes, outRes] = await Promise.all([
        apiTry<ScheduledDelivery[]>("/api/deliveries?status=SCHEDULED&zone=BANGALORE&limit=100&sortBy=scheduledDate"),
        apiTry<ScheduledDelivery[]>("/api/deliveries?status=OUT_FOR_DELIVERY&zone=BANGALORE&limit=100"),
      ]);
      if (cancelled) return;
      if (schedRes.error) {
        log.warn("scheduled bangalore deliveries load failed", { status: schedRes.status, message: schedRes.error });
        setActionError(schedRes.error);
      } else if (schedRes.data) {
        setDeliveries(schedRes.data);
      }
      if (outRes.error) {
        log.warn("out-for-delivery bangalore deliveries load failed", { status: outRes.status, message: outRes.error });
      } else if (outRes.data) {
        setOutDeliveries(outRes.data);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectOut = (id: string) => {
    setSelectedOut((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleDispatch = async () => {
    if (selected.size === 0) return;
    setDispatching(true);
    setActionError("");
    const dispatched = deliveries.filter((d) => selected.has(d.id));
    const { error, status } = await apiTry("/api/deliveries/batch", {
      method: "PUT",
      json: { deliveryIds: Array.from(selected), action: "OUT_FOR_DELIVERY" },
    });
    setDispatching(false);
    if (error) {
      log.warn("batch dispatch failed", { status, count: selected.size });
      setActionError(error);
      return;
    }
    // Screenshottable receipt of what just went out, for the WhatsApp group.
    const rows = dispatched.slice(0, 8).map((d) => ({ label: d.customerName, value: d.invoiceNo }));
    if (dispatched.length > 8) rows.push({ label: `+ ${dispatched.length - 8} more`, value: "" });
    setReceipt({
      referenceId: dispatched.length === 1 ? dispatched[0].invoiceNo : `${dispatched.length} orders dispatched`,
      items: rows,
    });
    setDeliveries((prev) => prev.filter((d) => !selected.has(d.id)));
    setOutDeliveries((prev) => [...dispatched, ...prev]);
    setSelected(new Set());
  };

  const handleDelivered = async () => {
    if (selectedOut.size === 0) return;
    setDelivering(true);
    setActionError("");
    const { error, status } = await apiTry("/api/deliveries/batch", {
      method: "PUT",
      json: { deliveryIds: Array.from(selectedOut), action: "DELIVERED" },
    });
    setDelivering(false);
    if (error) {
      log.warn("batch mark delivered failed", { status, count: selectedOut.size });
      setActionError(error);
      return;
    }
    setOutDeliveries((prev) => prev.filter((d) => !selectedOut.has(d.id)));
    setSelectedOut(new Set());
  };

  // ── Route computation for selected deliveries ──
  const selectedDeliveries = deliveries.filter((d) => selected.has(d.id));
  const routeSorted = sortByRoute(selectedDeliveries);
  const missingPincode = routeSorted.filter((d) => !d.customerPincode);
  const missingMaps = routeSorted.filter((d) => !d.mapsLink);
  const canGenerateRoute = selected.size > 0 && missingPincode.length === 0 && missingMaps.length === 0;

  // Sequence map: delivery id → position in route (1-based)
  const routeSequence: Record<string, number> = {};
  routeSorted.forEach((d, i) => { routeSequence[d.id] = i + 1; });

  // Display list — when routeMode is on and deliveries are selected, show sorted; otherwise group by area
  const displayList = tab === "dispatch" ? deliveries : outDeliveries;

  const areaGroups: Record<string, ScheduledDelivery[]> = {};
  for (const d of displayList) {
    const area = d.customerArea || "No Area";
    if (!areaGroups[area]) areaGroups[area] = [];
    areaGroups[area].push(d);
  }

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  }

  const activeCount = tab === "dispatch" ? deliveries.length : outDeliveries.length;

  return (
    <div className="max-w-xl mx-auto lg:max-w-4xl space-y-3.5 pb-40">
      {actionError && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError("")} className="underline font-semibold shrink-0 cursor-pointer">
            dismiss
          </button>
        </div>
      )}

      {/* Stitch Screen 5 compact mobile header */}
      <div className="flex items-center justify-between gap-2 min-h-[44px]">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/deliveries"
            className="inline-flex h-11 w-11 -ml-2 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 focus-ring shrink-0"
            aria-label="Back to Outward & Dispatch"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-slate-900 truncate">
              BLR Van Dispatch
            </h1>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              Nearest-first route from Yelahanka (560064)
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 tabular-nums">
          {activeCount} {activeCount === 1 ? "STOP" : "STOPS"}
        </span>
      </div>

      {/* KPI Summary Strip — 3 clean Stitch tiles */}
      <div className="grid grid-cols-3 gap-2">
        <KpiTile
          label="Scheduled"
          value={deliveries.length.toLocaleString("en-IN")}
          hint="Ready for van"
          active={tab === "dispatch"}
          onClick={() => setTab("dispatch")}
        />
        <KpiTile
          label="Out on Van"
          value={outDeliveries.length.toLocaleString("en-IN")}
          hint="In transit"
          tone="info"
          active={tab === "return"}
          onClick={() => setTab("return")}
        />
        <KpiTile
          label="Selected"
          value={(tab === "dispatch" ? selected.size : selectedOut.size).toLocaleString("en-IN")}
          hint={tab === "dispatch" ? "To load" : "To mark done"}
          tone={(tab === "dispatch" ? selected.size : selectedOut.size) > 0 ? "success" : "neutral"}
        />
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Dispatch views" className="flex bg-slate-100 border border-slate-200 rounded-xl p-1 gap-1">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "dispatch"}
          onClick={() => setTab("dispatch")}
          className={`flex-1 min-h-[44px] px-3 rounded-lg text-xs font-semibold tabular-nums transition-colors focus-ring cursor-pointer ${
            tab === "dispatch"
              ? "bg-white text-slate-900 border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Dispatch ({deliveries.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "return"}
          onClick={() => setTab("return")}
          className={`flex-1 min-h-[44px] px-3 rounded-lg text-xs font-semibold tabular-nums transition-colors focus-ring cursor-pointer ${
            tab === "return"
              ? "bg-white text-slate-900 border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Mark Delivered ({outDeliveries.length})
        </button>
      </div>

      {/* Route mode toggle (dispatch tab only) */}
      {tab === "dispatch" && deliveries.length > 0 && (
        <button
          type="button"
          aria-pressed={routeMode}
          onClick={() => setRouteMode((v) => !v)}
          className={`w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer focus-ring ${
            routeMode
              ? "bg-[#0F172A] text-white border-[#0F172A]"
              : "bg-white text-slate-900 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Navigation className="h-4 w-4" aria-hidden="true" />
          <span>{routeMode ? "Route Optimization Active — Stop Sequence Shown" : "Optimize Stop Order from Yelahanka"}</span>
        </button>
      )}

      {/* Route summary panel */}
      {tab === "dispatch" && routeMode && selected.size > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-bold text-slate-900 leading-relaxed">
              Route: BCH → {routeSorted.map((d, i) => `#${i + 1} ${d.customerArea || d.customerPincode || d.customerName}`).join(" → ")}
            </p>
            <span className="shrink-0 font-mono text-[11px] font-bold text-slate-600 tabular-nums">
              ~{totalRouteKm(routeSorted)} km
            </span>
          </div>

          {missingPincode.length > 0 && (
            <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
              <span><b>Missing pincode:</b> {missingPincode.map((d) => d.customerName).join(", ")}</span>
            </div>
          )}
          {missingMaps.length > 0 && (
            <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
              <span><b>Missing Maps pin:</b> {missingMaps.map((d) => d.customerName).join(", ")}</span>
            </div>
          )}
        </div>
      )}

      {/* Stop Cards */}
      {Object.keys(areaGroups).length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white text-center py-12 px-4">
          <Truck className="h-8 w-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-500">
            {tab === "dispatch" ? "No scheduled Bangalore deliveries" : "No deliveries out on van"}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(areaGroups).map(([area, items]) => (
            <section key={area} aria-label={area} className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500">
                  {area}
                </h2>
                <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                  {items.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {items.map((d) => {
                  const isSelected = tab === "dispatch" ? selected.has(d.id) : selectedOut.has(d.id);
                  const toggle = tab === "dispatch" ? toggleSelect : toggleSelectOut;
                  const seqNum = routeMode && tab === "dispatch" && isSelected ? routeSequence[d.id] : null;
                  const hasMaps = !!d.mapsLink;
                  const coords = getPincodeCoords(d.customerPincode);
                  const distKm = coords ? Math.round(haversineKm(BCH_COORDS, coords) * 10) / 10 : null;
                  const firstItem = d.lineItems?.[0]
                    ? `${d.lineItems[0].name}${d.lineItems.length > 1 ? ` +${d.lineItems.length - 1}` : ""}`
                    : "Cycle order";

                  return (
                    <div
                      key={d.id}
                      className={`rounded-xl border p-3.5 transition-colors flex items-center gap-3 ${
                        isSelected
                          ? "border-slate-900 bg-slate-50/70"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <label className="relative shrink-0 min-h-[44px] min-w-[36px] flex items-center justify-center cursor-pointer">
                        <input
                          type="checkbox"
                          aria-label={`Select ${d.invoiceNo} for ${d.customerName}`}
                          checked={isSelected}
                          onChange={() => toggle(d.id)}
                          className="h-5 w-5 rounded border-slate-300 accent-[#0F172A]"
                        />
                      </label>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-700 tabular-nums">
                            {seqNum ? `STOP ${seqNum}` : d.customerArea || "BLR STOP"}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-900 tabular-nums shrink-0">
                            {formatINR(d.invoiceAmount)}
                          </span>
                        </div>

                        <p className="text-sm text-slate-900 truncate">
                          <span className="font-mono font-bold tabular-nums">{d.invoiceNo}</span>
                          <span className="text-slate-300 mx-1.5" aria-hidden="true">·</span>
                          <span className="font-semibold">{d.customerName}</span>
                        </p>

                        <p className="text-xs text-slate-500 truncate tabular-nums">
                          {[d.customerArea, d.customerPincode, distKm !== null ? `${distKm} km` : null]
                            .filter(Boolean)
                            .join(" · ") || d.customerAddress || "Bangalore"}
                        </p>

                        <div className="pt-0.5">
                          <span
                            className={`inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold truncate ${
                              hasMaps
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-amber-200 bg-amber-50 text-amber-800"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${hasMaps ? "bg-emerald-600" : "bg-amber-600"}`}
                              aria-hidden="true"
                            />
                            <span className="truncate">{firstItem}</span>
                          </span>
                        </div>
                      </div>

                      {hasMaps ? (
                        <a
                          href={d.mapsLink!}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open Google Maps pin for ${d.customerName}`}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 focus-ring"
                        >
                          <MapPin className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                        </a>
                      ) : (
                        <span
                          title="Customer Google Maps pin not saved"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-slate-300"
                        >
                          <MapPin className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Sticky Bottom Action Bar (Screen 5 Mobile PWA) */}
      {tab === "dispatch" && selected.size > 0 && (
        <div className="fixed above-nav left-0 right-0 z-40 border-t border-slate-200 bg-white px-4 py-3 pb-safe">
          <div className="max-w-xl mx-auto lg:max-w-4xl space-y-2">
            {selected.size > 5 && (
              <div className="flex items-center justify-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 text-xs font-medium text-amber-900 tabular-nums">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                <span>{selected.size} stops selected — recommended max is 5 per van</span>
              </div>
            )}
            <div className="grid grid-cols-[auto_1fr] gap-2.5">
              {canGenerateRoute ? (
                <a
                  href={buildMapsUrl(routeSorted)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 active:bg-slate-100 whitespace-nowrap"
                >
                  <Navigation className="h-4 w-4 text-slate-600 shrink-0" aria-hidden="true" />
                  <span>Open Maps</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title="All selected stops need pincode & Maps link"
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-400 cursor-not-allowed whitespace-nowrap"
                >
                  <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Open Maps</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleDispatch()}
                disabled={dispatching}
                className="min-h-[48px] flex items-center justify-center gap-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl px-4 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                <span>
                  {dispatching
                    ? "Dispatching…"
                    : `Dispatch ${selected.size} ${selected.size === 1 ? "Stop" : "Stops"} Out`}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "return" && selectedOut.size > 0 && (
        <div className="fixed above-nav left-0 right-0 z-40 border-t border-slate-200 bg-white px-4 py-3 pb-safe">
          <div className="max-w-xl mx-auto lg:max-w-4xl">
            <button
              type="button"
              onClick={() => void handleDelivered()}
              disabled={delivering}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-4 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{delivering ? "Updating…" : `Mark ${selectedOut.size} Delivered`}</span>
            </button>
          </div>
        </div>
      )}

      <ActionConfirmation
        open={!!receipt}
        onClose={() => setReceipt(null)}
        type="success"
        title="Dispatched for Delivery"
        referenceId={receipt?.referenceId || ""}
        items={receipt?.items}
        details="Screenshot and share on the WhatsApp group for verification."
      />
    </div>
  );
}
