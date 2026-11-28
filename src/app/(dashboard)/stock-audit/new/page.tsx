"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2, Package } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ActionConfirmation } from "@/components/ui/action-confirmation";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { useStores } from "@/hooks/use-sites";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("stock-audit:new");

// GET /api/bins returns each bin's warehouse, which is what lets the bin step show only the
// bins inside the warehouse that was picked. `location` is the legacy free-text column — it is
// nullable and nothing here reads it any more (plan 1509-stock-count-scope-by-warehouse, A4).
interface Bin {
  id: string;
  code: string;
  name: string;
  location: string | null;
  nonAssemblable?: boolean;
  warehouse: { id: string; name: string; kind: "FLOOR" | "GODOWN" };
  _count: { products: number; binStocks?: number; units?: number };
  unitCounts?: { total: number; assembled: number; unassembled: number };
}

function getBinUnitTotal(b: Bin): number {
  return b.unitCounts?.total ?? b._count?.units ?? 0;
}

interface User {
  id: string;
  name: string;
  // GET /api/users selects role as a RELATION — { id, key, name } — not a string. Rendering
  // it directly threw "Objects are not valid as a React child" and tripped the error
  // boundary the moment the user list resolved, which is why the page painted and then died.
  role: { id: string; key: string; name: string } | null;
}

export default function NewStockAuditPage() {
  // Bins are always on (plan 2109, Q27): the `useBinTracking()` switch this page read was
  // removed, and the bin step always shows.
  const { stores, loading: storesLoading } = useStores();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as { userId?: string; role?: string } | undefined;

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  // Scope (plan 1509, D1): a store, then exactly ONE of its warehouses — the Floor or a
  // Godown — then exactly ONE bin in it (plan 2109, R36). "Whole warehouse" (Q2) is gone:
  // a count that cannot say which bin a difference belongs to cannot correct stock.
  const [storeId, setStoreId] = useState<string>("");
  const [warehouseId, setWarehouseId] = useState<string>("");
  const [selectedBin, setSelectedBin] = useState("");
  const [binSort, setBinSort] = useState<"qty-desc" | "code-asc">("qty-desc");
  const [bins, setBins] = useState<Bin[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [assignedTo, setAssignedTo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<{
    type: "success" | "warning" | "error" | "info";
    title: string;
    referenceId: string;
    description?: string;
    items?: Array<{ label: string; value: string }>;
    details?: string;
    redirectTo?: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [binsRes, usersRes] = await Promise.all([
        apiTry<Bin[]>("/api/bins"),
        apiTry<User[]>("/api/users"),
      ]);
      if (cancelled) return;
      // A person without the `bins` view grant lands here too, and then has no bin to pick —
      // so they cannot create an audit (R36). The error line below says why.
      if (binsRes.error) {
        log.warn("bins load failed", { message: binsRes.error });
        setError(`Could not load bins: ${binsRes.error}`);
      } else setBins(binsRes.data ?? []);
      // Team members for assignment. Was a raw `fetch().json()` that swallowed every failure.
      if (usersRes.error) log.warn("users load failed", { message: usersRes.error });
      else setUsers(usersRes.data ?? []);
    })();
    return () => { cancelled = true; };
  }, []);

  const selectedStore = stores.find((s) => s.id === storeId) ?? null;
  const selectedWarehouse = selectedStore?.warehouses.find((w) => w.id === warehouseId) ?? null;
  const warehouseBins = useMemo(() => {
    const filtered = bins.filter((b) => b.warehouse?.id === warehouseId);
    return [...filtered].sort((a, b) => {
      if (binSort === "qty-desc") {
        const diff = getBinUnitTotal(b) - getBinUnitTotal(a);
        if (diff !== 0) return diff;
      }
      return a.code.localeCompare(b.code);
    });
  }, [bins, warehouseId, binSort]);
  const pickedBin = warehouseBins.find((b) => b.id === selectedBin) ?? null;

  // Name the audit after what it actually covers — the same rule in both bin modes. Set where
  // the choice is made, not in an effect: an effect that sets state renders twice
  // (react-hooks/set-state-in-effect).
  const autoTitle = (warehouseName: string, binCode?: string) =>
    binCode ? `Stock Count - ${warehouseName} · Bin ${binCode}` : `Stock Count - ${warehouseName}`;

  const selectStore = (id: string) => {
    setStoreId(id);
    // A warehouse or bin picked under another store must not survive the switch — the server
    // refuses the pair, and the person would not know why.
    setWarehouseId("");
    setSelectedBin("");
  };

  const selectWarehouse = (id: string) => {
    setWarehouseId(id);
    setSelectedBin("");
    const w = selectedStore?.warehouses.find((x) => x.id === id);
    if (w) setTitle(autoTitle(w.name));
  };

  const selectBin = (bin: Bin) => {
    setSelectedBin(bin.id);
    if (selectedWarehouse) setTitle(autoTitle(selectedWarehouse.name, bin.code));
  };

  const handleSubmit = async () => {
    if (!storeId) { setError("Choose a store"); return; }
    if (!warehouseId) { setError("Choose a warehouse"); return; }
    if (!pickedBin) { setError("Choose a bin"); return; }
    if (!title || !dueDate) return;
    setSubmitting(true);
    setError("");

    const body: Record<string, unknown> = {
      title,
      dueDate,
      notes: notes || undefined,
      assignedToId: assignedTo || user?.userId,
      storeId,
      warehouseId,
      binId: pickedBin.id,
    };

    const { data, error: err, status } = await apiTry<{ id: string; countNo?: string }>(
      "/api/stock-counts",
      { method: "POST", json: body }
    );
    setSubmitting(false);

    if (err || !data) {
      log.error("stock count create failed", {
        status,
        storeId,
        warehouseId,
        binId: pickedBin?.id ?? null,
      });
      setError(err || "Failed to create stock count");
      return;
    }

    const assignedUser = users.find((u) => u.id === (assignedTo || user?.userId));
    const scopeText = `${selectedWarehouse?.name ?? "—"} · ${selectedStore?.name ?? "—"}${pickedBin ? ` · Bin ${pickedBin.code}` : ""}`;
    setConfirmation({
      type: "success",
      title: "Stock Count Created",
      referenceId: data.countNo || data.id,
      items: [
        { label: "Title", value: title },
        { label: "Assigned To", value: assignedUser?.name || "—" },
        { label: "Due Date", value: new Date(dueDate).toLocaleDateString("en-IN") },
        { label: "Scope", value: scopeText },
      ],
      redirectTo: `/stock-audit/${data.id}`,
    });
  };

  return (
    <div className="space-y-4 pb-10">
      <WorkbenchHeader
        eyebrow="Stock Audit · Setup"
        title="New Stock Count"
        subtitle="Select a store, warehouse, and bin to generate a physical count sheet"
        backHref="/stock-audit"
        backLabel="Back to audits"
      />

      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-4">
        {/* SCOPE — store, then ONE warehouse inside it, then ONE bin (required, plan 2109 R36). */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.04em] text-slate-600 mb-2">1 · Store *</label>
          {storesLoading && stores.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading stores…
            </div>
          ) : stores.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">No stores available</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {stores.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectStore(s.id)}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold border transition-colors focus-ring cursor-pointer ${
                    storeId === s.id
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {selectedStore && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.04em] text-slate-600 mb-2">2 · Warehouse *</label>
            <div className="grid grid-cols-2 gap-2">
              {selectedStore.warehouses.map((w) => {
                const isSelected = warehouseId === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => selectWarehouse(w.id)}
                    className={`min-h-[48px] rounded-lg px-2 py-1.5 text-sm font-semibold border transition-colors focus-ring flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                      isSelected
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="leading-tight text-center">{w.name}</span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-1.5 rounded-full ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : w.kind === "FLOOR"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {w.kind === "FLOOR" ? "Floor" : "Godown"}
                    </span>
                  </button>
                );
              })}
            </div>
            {selectedStore.warehouses.length === 0 && (
              <p className="text-[11px] text-slate-500 mt-2">
                {selectedStore.name} has no active warehouse — add one before counting here.
              </p>
            )}
          </div>
        )}

        {/* Bin — only the bins inside the picked warehouse */}
        {selectedWarehouse && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="block text-xs font-bold uppercase tracking-[0.04em] text-slate-600">3 · Bin *</label>
              {warehouseBins.length > 1 && (
                <div role="group" aria-label="Sort bins" className="inline-flex rounded-lg bg-slate-100 border border-slate-200/80 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    aria-pressed={binSort === "qty-desc"}
                    onClick={() => setBinSort("qty-desc")}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      binSort === "qty-desc"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Largest stock first
                  </button>
                  <button
                    type="button"
                    aria-pressed={binSort === "code-asc"}
                    onClick={() => setBinSort("code-asc")}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      binSort === "code-asc"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Bin code A–Z
                  </button>
                </div>
              )}
            </div>
            <div className="space-y-1.5 max-h-[50vh] overflow-y-auto">
              {warehouseBins.map((b) => {
                const isSelected = selectedBin === b.id;
                const unitTotal = getBinUnitTotal(b);
                const assembled = b.unitCounts?.assembled ?? 0;
                const unassembled = b.unitCounts?.unassembled ?? 0;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => selectBin(b)}
                    className={`w-full min-h-[44px] text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer focus-ring ${
                      isSelected
                        ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-semibold text-white">
                          {b.code}
                        </span>
                        <span className="text-sm font-medium text-slate-700 ml-1.5">{b.name}</span>
                        {b.nonAssemblable && (
                          <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                            Non-assemblable
                          </span>
                        )}
                      </div>
                      <div className="shrink-0 flex items-center gap-1.5 tabular-nums">
                        {!b.nonAssemblable && unitTotal > 0 && b.unitCounts && (
                          <span className="text-[11px] font-medium text-slate-500">
                            {assembled}A · {unassembled}U
                          </span>
                        )}
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          unitTotal > 0 ? "bg-blue-50 border border-blue-200 text-blue-700" : "bg-slate-100 text-slate-500"
                        }`}>
                          {unitTotal} {unitTotal === 1 ? "item" : "items"}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {warehouseBins.length === 0 && (
              <p className="text-[11px] text-slate-500 mt-2">
                No bins in this warehouse. Add one on /bins before counting here.
              </p>
            )}
          </div>
        )}

        {pickedBin && (
          <div className="flex items-start gap-2.5 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
            <Package className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-slate-600">
              The count lists what bin <span className="font-mono font-semibold text-slate-900">{pickedBin.code}</span> is recorded to hold
              {getBinUnitTotal(pickedBin) === 0 ? " — nothing yet, so it starts empty" : ` (${getBinUnitTotal(pickedBin)} ${getBinUnitTotal(pickedBin) === 1 ? "item" : "items"})`}. Anything
              else found in the bin is added by search while counting.
              {pickedBin.nonAssemblable
                ? " This bin is non-assemblable: items are counted as one number."
                : " Each item is counted as Assembled or Unassembled."}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
          <div className="sm:col-span-2">
            <label htmlFor="audit-title" className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
            <Input
              id="audit-title"
              placeholder="e.g. Stock Count - Assembly Bin"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="audit-due" className="block text-xs font-semibold text-slate-700 mb-1">Due Date *</label>
            <Input
              id="audit-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="min-h-[44px]"
            />
          </div>

          {/* Assign To — ADMIN must assign to someone else (cannot count themselves) */}
          {users.length > 0 && (
            <div>
              <label htmlFor="audit-assignee" className="block text-xs font-semibold text-slate-700 mb-1">Assign To *</label>
              <select
                id="audit-assignee"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              >
                <option value="">Select a team member…</option>
                {users.filter((u) => u.id !== (user as { userId?: string })?.userId).map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role?.name ?? "No role"})</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="audit-notes" className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
          <textarea
            id="audit-notes"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent min-h-[80px]"
            placeholder="Any instructions for the person counting…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {(() => {
          const missing: string[] = [];
          if (!storeId) missing.push("store");
          if (!warehouseId) missing.push("warehouse");
          if (!pickedBin) missing.push("bin");
          if (!title) missing.push("title");
          if (!dueDate) missing.push("due date");
          if (!assignedTo) missing.push("assignee");
          const disabled = missing.length > 0 || submitting;
          return (
            <>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={disabled}
                className="w-full min-h-[48px] bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors focus-ring"
              >
                {submitting ? "Creating…" : "Create Stock Count"}
              </button>
              {missing.length > 0 && !submitting && (
                <p className="text-xs text-slate-500 text-center">Add {missing.join(", ")} to enable.</p>
              )}
            </>
          );
        })()}
      </div>

      <ActionConfirmation
        open={!!confirmation}
        onClose={() => {
          const redirectTo = confirmation?.redirectTo;
          setConfirmation(null);
          if (redirectTo) router.push(redirectTo);
        }}
        type={confirmation?.type || "success"}
        title={confirmation?.title || ""}
        referenceId={confirmation?.referenceId || ""}
        items={confirmation?.items}
        details={confirmation?.details}
      />
    </div>
  );
}
