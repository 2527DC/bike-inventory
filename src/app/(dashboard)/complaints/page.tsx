"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { usePermissions } from "@/lib/use-permissions";
import {
  AlertCircle,
  Search,
  Wrench,
  CheckCircle2,
  User,
  Phone,
  Barcode,
  Bike,
  ShieldAlert,
  Calendar,
  Filter,
  RefreshCw,
  Check,
  X,
  PlusCircle,
  Award,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("complaints:ui");

interface ComplaintItem {
  id: string;
  ticketNo: string;
  customerName: string;
  customerPhone: string;
  description: string;
  photoUrl: string | null;
  isAssemblyFault: boolean;
  status: "OPEN" | "RESOLVED" | "DISMISSED";
  createdAt: string;
  unit: {
    id: string;
    unitCode: string;
    product: {
      id: string;
      name: string;
      sku: string;
      brand: { name: string } | null;
      category: { name: string } | null;
    };
    warehouse: { id: string; name: string };
    bin: { id: string; code: string; name: string } | null;
    assembledBy: { id: string; name: string; email: string } | null;
  };
  faultMechanic: { id: string; name: string; email: string } | null;
  attributedBy: { id: string; name: string } | null;
}

interface UnitLookupResult {
  id: string;
  unitCode: string;
  frameNumber: string | null;
  status: string;
  product: {
    id: string;
    name: string;
    sku: string;
    brand: { id: string; name: string } | null;
    category: { id: string; name: string } | null;
  };
  warehouse: { id: string; name: string };
  bin: { id: string; code: string; name: string } | null;
  assembledBy: { id: string; name: string; email: string } | null;
  complaints: Array<{
    id: string;
    ticketNo: string;
    customerName: string;
    description: string;
    isAssemblyFault: boolean;
    status: string;
    createdAt: string;
  }>;
}

export default function ComplaintsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
        </div>
      }
    >
      <ComplaintsPageContent />
    </Suspense>
  );
}

function ComplaintsPageContent() {
  const searchParams = useSearchParams();
  const { canCreate, canApprove: canApproveCheck, canEdit } = usePermissions();
  const canLogComplaint = canCreate("complaints");
  const canApproveFault = canApproveCheck("complaints");
  const canEditComplaint = canEdit("complaints");

  const initialTab = searchParams.get("tab") === "intake" ? "intake" : searchParams.get("tab") === "analytics" ? "analytics" : "queue";
  const [activeTab, setActiveTab] = useState<"intake" | "queue" | "analytics">(initialTab);

  // Queue state
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [faultFilter, setFaultFilter] = useState("ALL");

  // Counter intake state
  const initialUnitCode = searchParams.get("unitCode") || "";
  const [unitCodeInput, setUnitCodeInput] = useState(initialUnitCode);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [matchedUnit, setMatchedUnit] = useState<UnitLookupResult | null>(null);

  const [customerName, setCustomerName] = useState(searchParams.get("customerName") || "");
  const [customerPhone, setCustomerPhone] = useState(searchParams.get("customerPhone") || "");
  const [description, setDescription] = useState(
    searchParams.get("reason") || searchParams.get("issue") || ""
  );
  const [photoUrl, setPhotoUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState<ComplaintItem | null>(null);

  // Attribution modal state
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintItem | null>(null);
  const [isFault, setIsFault] = useState(false);
  const [faultMechanicId, setFaultMechanicId] = useState("");
  const [mechanicsList, setMechanicsList] = useState<Array<{ id: string; name: string }>>([]);
  const [attributing, setAttributing] = useState(false);
  const [attrError, setAttrError] = useState("");

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (faultFilter === "FAULT") params.set("isAssemblyFault", "true");
    if (faultFilter === "NOT_FAULT") params.set("isAssemblyFault", "false");
    if (search.trim()) params.set("search", search.trim());

    const { data, error } = await apiTry<ComplaintItem[] | { items: ComplaintItem[]; total: number }>(
      `/api/complaints?${params.toString()}`
    );
    if (!error && data) {
      setComplaints(Array.isArray(data) ? data : data.items || []);
    } else {
      log.error("Failed to load complaints", { error });
    }
    setLoading(false);
  }, [statusFilter, faultFilter, search]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  // Load mechanics for attribution dropdown
  useEffect(() => {
    apiTry<Array<{ id: string; name: string }> | { items: Array<{ id: string; name: string }> }>("/api/users?limit=100").then(
      ({ data }) => {
        if (Array.isArray(data)) {
          setMechanicsList(data);
        } else if (data?.items) {
          setMechanicsList(data.items);
        }
      }
    );
  }, []);

  // Auto-lookup unit code when pre-filled via URL query param
  useEffect(() => {
    if (!initialUnitCode.trim()) return;
    let cancelled = false;
    (async () => {
      setLookupLoading(true);
      setLookupError("");
      const code = initialUnitCode.trim().toUpperCase();
      const { data, error } = await apiTry<UnitLookupResult>(`/api/complaints/lookup?code=${encodeURIComponent(code)}`);
      if (cancelled) return;
      if (error || !data) {
        setLookupError(error || "No bicycle found with this unit code. Check the frame sticker.");
      } else {
        setMatchedUnit(data);
      }
      setLookupLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [initialUnitCode]);

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!unitCodeInput.trim()) return;

    setLookupLoading(true);
    setLookupError("");
    setMatchedUnit(null);

    const code = unitCodeInput.trim().toUpperCase();
    const { data, error } = await apiTry<UnitLookupResult>(`/api/complaints/lookup?code=${encodeURIComponent(code)}`);

    if (error || !data) {
      setLookupError(error || "No bicycle found with this unit code. Check the frame sticker.");
    } else {
      setMatchedUnit(data);
    }
    setLookupLoading(false);
  };

  const handleCreateComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedUnit) return;
    if (!customerName.trim() || !customerPhone.trim() || !description.trim()) {
      setSubmitError("Please fill out customer name, phone, and issue description");
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    const { data, error } = await apiTry<ComplaintItem>("/api/complaints", {
      method: "POST",
      json: {
        unitCode: matchedUnit.unitCode,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        description: description.trim(),
        photoUrl: photoUrl.trim() || null,
      },
    });

    setSubmitting(false);

    if (error || !data) {
      setSubmitError(error || "Failed to log complaint");
    } else {
      setSubmitSuccess(data);
      // Reset form
      setUnitCodeInput("");
      setMatchedUnit(null);
      setCustomerName("");
      setCustomerPhone("");
      setDescription("");
      setPhotoUrl("");
      fetchComplaints();
    }
  };

  const openAttribution = (c: ComplaintItem) => {
    setSelectedComplaint(c);
    setIsFault(c.isAssemblyFault);
    setFaultMechanicId(c.faultMechanic?.id || c.unit.assembledBy?.id || "");
    setAttrError("");
  };

  const handleSaveAttribution = async () => {
    if (!selectedComplaint) return;
    setAttributing(true);
    setAttrError("");

    const { data, error } = await apiTry<ComplaintItem>(
      `/api/complaints/${selectedComplaint.id}/attribute-fault`,
      {
        method: "POST",
        json: {
          isAssemblyFault: isFault,
          faultMechanicId: isFault ? faultMechanicId : null,
        },
      }
    );

    setAttributing(false);
    if (error || !data) {
      setAttrError(error || "Failed to save attribution");
    } else {
      setSelectedComplaint(null);
      fetchComplaints();
    }
  };

  const handleStatusChange = async (id: string, newStatus: "RESOLVED" | "DISMISSED" | "OPEN") => {
    const { error } = await apiTry(`/api/complaints/${id}`, {
      method: "PATCH",
      json: { status: newStatus },
    });
    if (!error) {
      fetchComplaints();
    }
  };

  // Stats
  const totalComplaints = complaints.length;
  const openComplaints = complaints.filter((c) => c.status === "OPEN").length;
  const assemblyFaults = complaints.filter((c) => c.isAssemblyFault).length;
  const resolvedComplaints = complaints.filter((c) => c.status === "RESOLVED").length;

  // Mechanics Analytics aggregation
  const mechanicStatsMap = new Map<
    string,
    { id: string; name: string; totalComplaints: number; assemblyFaults: number }
  >();

  complaints.forEach((c) => {
    const m = c.faultMechanic || c.unit.assembledBy;
    if (m) {
      const existing = mechanicStatsMap.get(m.id) || {
        id: m.id,
        name: m.name,
        totalComplaints: 0,
        assemblyFaults: 0,
      };
      existing.totalComplaints += 1;
      if (c.isAssemblyFault) existing.assemblyFaults += 1;
      mechanicStatsMap.set(m.id, existing);
    }
  });

  const mechanicStats = Array.from(mechanicStatsMap.values()).sort(
    (a, b) => b.assemblyFaults - a.assemblyFaults
  );

  return (
    <div className="space-y-3 pb-10">
      {/* Compact Stitch Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
            <AlertCircle className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 leading-tight truncate">
              Cycle Complaints & Quality Audit
            </h1>
            <p className="text-[11px] text-slate-500 truncate">
              Frame sticker lookup (U-xxxxxx) & mechanic fault attribution
            </p>
          </div>
        </div>

        {canLogComplaint && (
          <Button
            onClick={() => {
              setActiveTab("intake");
              setSubmitSuccess(null);
            }}
            className="bg-slate-900 hover:bg-slate-800 text-white gap-1.5 h-8 px-3 text-xs font-semibold whitespace-nowrap shrink-0 shadow-xs"
          >
            <PlusCircle className="h-3.5 w-3.5" /> Log Complaint
          </Button>
        )}
      </div>

      {/* Compact 4-Column KPI Strip */}
      <div className="grid grid-cols-4 gap-2">
        <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-2xs">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
            Total
          </p>
          <p className="text-lg font-bold text-slate-900 tabular-nums leading-tight mt-0.5">
            {totalComplaints}
          </p>
          <p className="text-[10px] text-slate-400 truncate">All logged</p>
        </div>

        <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 px-2.5 py-2 shadow-2xs">
          <p className="text-[10px] font-semibold text-amber-700 uppercase tracking-wide whitespace-nowrap">
            Open
          </p>
          <p className="text-lg font-bold text-amber-900 tabular-nums leading-tight mt-0.5">
            {openComplaints}
          </p>
          <p className="text-[10px] text-amber-600 truncate">Pending</p>
        </div>

        <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 px-2.5 py-2 shadow-2xs">
          <p className="text-[10px] font-semibold text-rose-700 uppercase tracking-wide whitespace-nowrap">
            Faults
          </p>
          <p className="text-lg font-bold text-rose-900 tabular-nums leading-tight mt-0.5">
            {assemblyFaults}
          </p>
          <p className="text-[10px] text-rose-600 truncate">Mechanic</p>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-2.5 py-2 shadow-2xs">
          <p className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wide whitespace-nowrap">
            Resolved
          </p>
          <p className="text-lg font-bold text-emerald-900 tabular-nums leading-tight mt-0.5">
            {resolvedComplaints}
          </p>
          <p className="text-[10px] text-emerald-600 truncate">Closed</p>
        </div>
      </div>

      {/* Compact Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setActiveTab("queue")}
          className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === "queue"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Filter className="h-3.5 w-3.5 shrink-0" />
          <span>Queue ({totalComplaints})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("intake")}
          className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === "intake"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Barcode className="h-3.5 w-3.5 shrink-0" />
          <span>Sticker Intake</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("analytics")}
          className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
            activeTab === "analytics"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Award className="h-3.5 w-3.5 shrink-0" />
          <span>Quality Audit</span>
        </button>
      </div>

      {/* TAB 1: COUNTER INTAKE */}
      {activeTab === "intake" && (
        <div className="space-y-3">
          {submitSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-900 truncate">
                    Logged {submitSuccess.ticketNo} · {submitSuccess.unit.unitCode}
                  </p>
                  <p className="text-[11px] text-emerald-700 truncate">
                    Complaint recorded and added to queue.
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSubmitSuccess(null)}
                  className="text-[11px] h-7 px-2.5 bg-white"
                >
                  New
                </Button>
                <Button
                  size="sm"
                  onClick={() => setActiveTab("queue")}
                  className="text-[11px] h-7 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  Queue
                </Button>
              </div>
            </div>
          )}

          <Card className="border-slate-200/90 shadow-xs">
            <CardContent className="p-3.5 space-y-3.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Barcode className="h-3.5 w-3.5 text-indigo-600" /> 1. Frame Unit Code
                  </h3>
                  <span className="text-[10px] text-slate-400">Sticker e.g. U-000101</span>
                </div>

                <form onSubmit={handleLookup} className="flex gap-2 mt-2">
                  <Input
                    value={unitCodeInput}
                    onChange={(e) => setUnitCodeInput(e.target.value.toUpperCase())}
                    placeholder="Enter U-xxxxxx..."
                    className="h-9 font-mono font-semibold uppercase tracking-wider text-xs"
                    disabled={lookupLoading}
                  />
                  <Button
                    type="submit"
                    disabled={lookupLoading || !unitCodeInput.trim()}
                    className="h-9 px-3 text-xs shrink-0 gap-1.5"
                  >
                    {lookupLoading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                    Lookup
                  </Button>
                </form>
                {lookupError && <p className="text-[11px] font-medium text-rose-600 mt-1.5">{lookupError}</p>}
              </div>

              {/* Matched bicycle card */}
              {matchedUnit && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-md shrink-0">
                        <Bike className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.2 rounded">
                            {matchedUnit.unitCode}
                          </span>
                          <span className="text-[11px] text-slate-500 truncate">
                            {matchedUnit.product.brand?.name || "No Brand"} · {matchedUnit.product.category?.name || "Cycle"}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                          {matchedUnit.product.name}
                        </h4>
                      </div>
                    </div>
                    <Badge variant="default" className="text-[10px] font-mono shrink-0">
                      {matchedUnit.status}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/80 text-[11px]">
                    <span className="text-slate-600 flex items-center gap-1 truncate">
                      <Wrench className="h-3 w-3 text-slate-400 shrink-0" />
                      Builder: <strong className="text-slate-900">{matchedUnit.assembledBy?.name || "Unassigned"}</strong>
                    </span>
                    <span className="text-slate-500 truncate">
                      Store: <strong className="text-slate-800">{matchedUnit.warehouse.name}</strong>
                    </span>
                  </div>

                  {matchedUnit.complaints?.length > 0 && (
                    <div className="px-2.5 py-1.5 bg-amber-50 rounded-md border border-amber-200 text-[11px] text-amber-800">
                      ⚠️ Has <span className="font-bold">{matchedUnit.complaints.length}</span> prior complaint(s).
                    </div>
                  )}
                </div>
              )}

              {/* Complaint Form */}
              {(matchedUnit || customerName || customerPhone || description) && (
                <form onSubmit={handleCreateComplaint} className="space-y-3 pt-2.5 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-indigo-600" /> 2. Customer & Issue Details
                  </h3>
                  {!matchedUnit && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
                      Scan or lookup the bicycle frame unit code above to submit.
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">Customer Name *</label>
                      <Input
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Full name"
                        className="h-8 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">Customer Phone *</label>
                      <Input
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="9845012345"
                        className="h-8 text-xs"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">Complaint Description *</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe reported issue (e.g. brake rub, derailleur skipping)..."
                      className="w-full rounded-md border border-slate-300 p-2 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900 min-h-[64px]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">Photo URL (Optional)</label>
                    <Input
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      placeholder="https://..."
                      className="h-8 text-xs"
                    />
                  </div>

                  {submitError && <p className="text-[11px] font-medium text-rose-600">{submitError}</p>}

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold h-9 text-xs"
                  >
                    {submitting ? "Logging Ticket..." : "Submit Complaint Ticket"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: QUEUE */}
      {activeTab === "queue" && (
        <div className="space-y-2.5">
          {/* Compact Single-Row Filter Bar */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ticket, customer, unit..."
                className="pl-8 h-8 text-xs"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 shrink-0"
            >
              <option value="ALL">All Status</option>
              <option value="OPEN">Open</option>
              <option value="RESOLVED">Resolved</option>
              <option value="DISMISSED">Dismissed</option>
            </select>

            <select
              value={faultFilter}
              onChange={(e) => setFaultFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 shrink-0"
            >
              <option value="ALL">All Types</option>
              <option value="FAULT">Faults</option>
              <option value="NOT_FAULT">General</option>
            </select>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchComplaints}
              disabled={loading}
              aria-label="Refresh complaints"
              className="h-8 w-8 p-0 shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>

          {/* List */}
          {loading ? (
            <div className="text-center py-8 text-slate-400 text-xs">Loading complaints...</div>
          ) : complaints.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <CheckCircle2 className="h-6 w-6 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-700">No complaints found</p>
              <p className="text-[11px] text-slate-400">Everything looks clean or matches no filters.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {complaints.map((c) => (
                <Card
                  key={c.id}
                  className={`border-slate-200/90 shadow-2xs transition-all hover:border-slate-300 ${
                    c.isAssemblyFault ? "border-l-4 border-l-rose-500" : ""
                  }`}
                >
                  <CardContent className="p-3 space-y-2">
                    {/* Top row: Badges + Action buttons */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[11px] font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                          {c.ticketNo}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded">
                          {c.unit.unitCode}
                        </span>
                        <Badge
                          variant={
                            c.status === "OPEN"
                              ? "warning"
                              : c.status === "RESOLVED"
                              ? "success"
                              : "default"
                          }
                          className="text-[10px] px-1.5 py-0"
                        >
                          {c.status}
                        </Badge>
                        {c.isAssemblyFault ? (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center gap-1">
                            <ShieldAlert className="h-2.5 w-2.5" /> Fault
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            General
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {canApproveFault && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openAttribution(c)}
                            className="text-[11px] h-7 px-2 gap-1 border-rose-200 hover:bg-rose-50 hover:text-rose-800"
                          >
                            <ShieldAlert className="h-3 w-3" /> Attribute Fault
                          </Button>
                        )}
                        {canEditComplaint && c.status === "OPEN" && (
                          <Button
                            size="sm"
                            onClick={() => handleStatusChange(c.id, "RESOLVED")}
                            className="text-[11px] h-7 px-2 bg-emerald-700 hover:bg-emerald-800 text-white gap-1"
                          >
                            <Check className="h-3 w-3" /> Resolve
                          </Button>
                        )}
                        {canEditComplaint && c.status === "OPEN" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusChange(c.id, "DISMISSED")}
                            className="text-[11px] h-7 px-1.5 text-slate-500 hover:bg-slate-100"
                          >
                            Dismiss
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Product & Description */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 truncate">
                        {c.unit.product.name}
                        <span className="text-slate-400 font-normal text-[11px] ml-1.5">
                          ({c.unit.product.brand?.name || "BCH"})
                        </span>
                      </h4>
                      <p className="text-xs text-slate-700 mt-1 bg-slate-50 px-2.5 py-1.5 rounded-md border border-slate-100">
                        {c.description}
                      </p>
                    </div>

                    {/* Footer Meta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3 text-slate-400" /> {c.customerName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3 text-slate-400" /> {c.customerPhone}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Wrench className="h-3 w-3 text-slate-400" />
                          <strong className="text-slate-700">{c.unit.assembledBy?.name || "Unknown"}</strong>
                        </span>
                        {c.isAssemblyFault && c.faultMechanic && (
                          <span className="text-rose-700 font-semibold">
                            Fault: {c.faultMechanic.name}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <Calendar className="h-2.5 w-2.5" /> {new Date(c.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MECHANIC QUALITY AUDIT */}
      {activeTab === "analytics" && (
        <div className="space-y-2.5">
          <div className="bg-slate-900 text-white px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-xs font-bold">Mechanic Quality & Reliability Index</h3>
              <p className="text-[11px] text-slate-300 truncate">
                Attributed build faults per mechanic from post-sale customer complaints.
              </p>
            </div>
            <Award className="h-5 w-5 text-amber-400 shrink-0" />
          </div>

          <Card className="border-slate-200/90 shadow-2xs overflow-hidden">
            <CardContent className="p-0">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase tracking-wide font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2">Mechanic</th>
                    <th className="px-2 py-2 text-center">Complaints</th>
                    <th className="px-2 py-2 text-center">Faults</th>
                    <th className="px-3 py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mechanicStats.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-6 text-slate-400 text-xs">
                        No mechanic complaint records yet.
                      </td>
                    </tr>
                  ) : (
                    mechanicStats.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/50">
                        <td className="px-3 py-2 font-semibold text-slate-900 flex items-center gap-1.5">
                          <div className="p-1 bg-slate-100 rounded-full shrink-0">
                            <User className="h-3 w-3 text-slate-600" />
                          </div>
                          <span className="truncate">{m.name}</span>
                        </td>
                        <td className="px-2 py-2 text-center font-semibold text-slate-700 tabular-nums">
                          {m.totalComplaints}
                        </td>
                        <td className="px-2 py-2 text-center">
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                              m.assemblyFaults > 0
                                ? "bg-rose-100 text-rose-800 border border-rose-200"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {m.assemblyFaults}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          {m.assemblyFaults === 0 ? (
                            <Badge variant="success" className="text-[10px]">
                              Flawless
                            </Badge>
                          ) : m.assemblyFaults <= 2 ? (
                            <Badge variant="warning" className="text-[10px]">
                              Attention
                            </Badge>
                          ) : (
                            <Badge variant="danger" className="text-[10px]">
                              High Faults
                            </Badge>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Attribution Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-rose-600" /> Quality Fault Attribution
              </h3>
              <button
                onClick={() => setSelectedComplaint(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-900 truncate">{selectedComplaint.unit.product.name}</p>
                  <span className="font-mono text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.2 rounded shrink-0">
                    {selectedComplaint.unit.unitCode}
                  </span>
                </div>
                <p className="text-slate-600 mt-1">"{selectedComplaint.description}"</p>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFault}
                    onChange={(e) => setIsFault(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Confirm as Mechanic Assembly Fault
                  </span>
                </label>
                <p className="text-[11px] text-slate-500 pl-6">
                  Attributes this issue to faulty assembly or adjustment during workshop build.
                </p>
              </div>

              {isFault && (
                <div className="pt-1 pl-6 space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700">Attributed Mechanic *</label>
                  <select
                    value={faultMechanicId}
                    onChange={(e) => setFaultMechanicId(e.target.value)}
                    className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                  >
                    <option value="">Select Mechanic...</option>
                    {mechanicsList.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} {m.id === selectedComplaint.unit.assembledBy?.id ? "(Built this bike)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {attrError && <p className="text-[11px] font-medium text-rose-600">{attrError}</p>}
            </div>

            <div className="flex gap-2 pt-2.5 border-t border-slate-100">
              <Button
                variant="outline"
                onClick={() => setSelectedComplaint(null)}
                disabled={attributing}
                className="flex-1 h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveAttribution}
                disabled={attributing}
                className="flex-1 h-8 text-xs bg-slate-900 hover:bg-slate-800 text-white"
              >
                {attributing ? "Saving..." : "Save Attribution"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
