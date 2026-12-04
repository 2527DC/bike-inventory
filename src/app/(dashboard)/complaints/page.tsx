"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { usePermissions } from "@/lib/use-permissions";
import {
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
  Box,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WorkbenchHeader, KpiTile } from "@/components/ui/workbench";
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
    soldAsBoxPiece?: boolean;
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
  soldAsBoxPiece?: boolean;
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
    let cancelled = false;
    (async () => {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (faultFilter === "FAULT") params.set("isAssemblyFault", "true");
      if (faultFilter === "NOT_FAULT") params.set("isAssemblyFault", "false");
      if (search.trim()) params.set("search", search.trim());

      const { data, error } = await apiTry<ComplaintItem[] | { items: ComplaintItem[]; total: number }>(
        `/api/complaints?${params.toString()}`
      );
      if (cancelled) return;
      if (!error && data) {
        setComplaints(Array.isArray(data) ? data : data.items || []);
      } else {
        log.error("Failed to load complaints", { error });
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [statusFilter, faultFilter, search]);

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
    <div className="space-y-4 pb-10">
      <WorkbenchHeader
        eyebrow="Quality Assurance"
        title="Cycle Complaints & Quality Audit"
        subtitle="Frame sticker lookup (U-xxxxxx) and mechanic fault attribution"
        actions={
          canLogComplaint ? (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setActiveTab("intake");
                setSubmitSuccess(null);
              }}
              className="min-h-[44px] sm:min-h-[36px] gap-1.5 whitespace-nowrap shrink-0"
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Complaint</span>
            </Button>
          ) : undefined
        }
      />

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <KpiTile label="Total Logged" value={totalComplaints} hint="All tickets" />
        <KpiTile
          label="Open Queue"
          value={openComplaints}
          tone={openComplaints > 0 ? "warning" : "neutral"}
          hint="Pending resolution"
        />
        <KpiTile
          label="Assembly Faults"
          value={assemblyFaults}
          tone={assemblyFaults > 0 ? "danger" : "neutral"}
          hint="Mechanic attributed"
        />
        <KpiTile label="Resolved" value={resolvedComplaints} tone="success" hint="Closed" />
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setActiveTab("queue")}
          className={`min-h-[44px] sm:min-h-[36px] px-2 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-ring ${
            activeTab === "queue"
              ? "bg-[#185ad8] text-white"
              : "text-[#526178] hover:text-[#18283e]"
          }`}
        >
          <Filter className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">Queue ({totalComplaints})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("intake")}
          className={`min-h-[44px] sm:min-h-[36px] px-2 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-ring ${
            activeTab === "intake"
              ? "bg-[#185ad8] text-white"
              : "text-[#526178] hover:text-[#18283e]"
          }`}
        >
          <Barcode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Sticker Intake</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("analytics")}
          className={`min-h-[44px] sm:min-h-[36px] px-2 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-ring ${
            activeTab === "analytics"
              ? "bg-[#185ad8] text-white"
              : "text-[#526178] hover:text-[#18283e]"
          }`}
        >
          <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Quality Audit</span>
        </button>
      </div>

      {/* TAB 1: COUNTER INTAKE */}
      {activeTab === "intake" && (
        <div className="space-y-3">
          {submitSuccess && (
            <div className="p-3.5 rounded-lg bg-green-50 border border-green-200 border-l-4 border-l-green-600 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-4 w-4 text-green-700 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-green-900 tabular-nums">
                    Logged {submitSuccess.ticketNo} · {submitSuccess.unit.unitCode}
                  </p>
                  <p className="text-[11px] text-green-800">
                    Complaint recorded and added to queue.
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSubmitSuccess(null)}
                  className="min-h-[40px] sm:min-h-[32px] text-xs bg-white"
                >
                  New
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setActiveTab("queue")}
                  className="min-h-[40px] sm:min-h-[32px] text-xs"
                >
                  View Queue
                </Button>
              </div>
            </div>
          )}

          <Card>
            <CardContent className="p-4 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-[0.04em] flex items-center gap-1.5">
                    <Barcode className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" /> 1. Frame Unit Code
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">Sticker e.g. U-000101</span>
                </div>

                <form onSubmit={handleLookup} className="flex gap-2 mt-2">
                  <Input
                    value={unitCodeInput}
                    onChange={(e) => setUnitCodeInput(e.target.value.toUpperCase())}
                    placeholder="Enter U-xxxxxx..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="min-h-[44px] sm:min-h-[40px] font-mono font-semibold uppercase tracking-wider text-xs"
                    disabled={lookupLoading}
                  />
                  <Button
                    type="submit"
                    disabled={lookupLoading || !unitCodeInput.trim()}
                    className="min-h-[44px] sm:min-h-[40px] px-4 text-xs shrink-0 gap-1.5"
                  >
                    {lookupLoading ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Lookup
                  </Button>
                </form>
                {lookupError && <p className="text-xs font-medium text-red-600 mt-1.5">{lookupError}</p>}
              </div>

              {/* Matched bicycle card */}
              {matchedUnit && (
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 border-l-4 border-l-slate-900 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 bg-white border border-slate-200 text-slate-800 rounded-md shrink-0">
                        <Bike className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[11px] font-bold text-white bg-slate-900 px-2 py-0.5 rounded tabular-nums">
                            {matchedUnit.unitCode}
                          </span>
                          {matchedUnit.soldAsBoxPiece && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#1D4ED8]">
                              <Box className="h-3 w-3" aria-hidden="true" />
                              Sold Box-Piece Carton
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500">
                            {matchedUnit.product.brand?.name || "No Brand"} · {matchedUnit.product.category?.name || "Cycle"}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 mt-1 break-words">
                          {matchedUnit.product.name}
                        </h4>
                      </div>
                    </div>
                    <Badge variant="default" className="font-mono shrink-0">
                      {matchedUnit.status}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200 text-[11px] flex-wrap">
                    <span className="text-slate-600 flex items-center gap-1">
                      <Wrench className="h-3 w-3 text-slate-400 shrink-0" aria-hidden="true" />
                      Builder: <strong className="text-slate-900">{matchedUnit.assembledBy?.name || "Unassigned"}</strong>
                    </span>
                    <span className="text-slate-500">
                      Store: <strong className="text-slate-800">{matchedUnit.warehouse.name}</strong>
                    </span>
                  </div>

                  {matchedUnit.complaints?.length > 0 && (
                    <div className="px-2.5 py-1.5 bg-amber-50 rounded-md border border-amber-200 text-[11px] text-amber-800 tabular-nums">
                      Has <span className="font-bold">{matchedUnit.complaints.length}</span> prior complaint(s).
                    </div>
                  )}
                </div>
              )}

              {/* Complaint Form */}
              {(matchedUnit || customerName || customerPhone || description) && (
                <form onSubmit={handleCreateComplaint} className="space-y-3 pt-3 border-t border-slate-200">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-[0.04em] flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" /> 2. Customer & Issue Details
                  </h3>
                  {!matchedUnit && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                      Scan or lookup the bicycle frame unit code above to submit.
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="complaint-cust-name" className="block text-xs font-semibold text-slate-700 mb-1">
                        Customer Name *
                      </label>
                      <Input
                        id="complaint-cust-name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Full name"
                        autoComplete="name"
                        className="min-h-[44px] sm:min-h-[40px]"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="complaint-cust-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                        Customer Phone *
                      </label>
                      <Input
                        id="complaint-cust-phone"
                        type="tel"
                        inputMode="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="9845012345"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        className="min-h-[44px] sm:min-h-[40px] tabular-nums"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="complaint-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                      Complaint Description *
                    </label>
                    <textarea
                      id="complaint-desc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe reported issue (e.g. brake rub, derailleur skipping)..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 min-h-[76px]"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="complaint-photo-url" className="block text-xs font-semibold text-slate-700 mb-1">
                      Photo URL (Optional)
                    </label>
                    <Input
                      id="complaint-photo-url"
                      type="url"
                      inputMode="url"
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      placeholder="https://..."
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="min-h-[44px] sm:min-h-[40px]"
                    />
                  </div>

                  {submitError && <p className="text-xs font-medium text-red-600">{submitError}</p>}

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px]"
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
        <div className="space-y-3">
          {/* Filter Bar */}
          <search aria-label="Filter complaints queue" className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ticket, customer, unit..."
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="pl-9 min-h-[44px] sm:min-h-[38px] text-xs"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 shrink-0"
            >
              <option value="ALL">All Status</option>
              <option value="OPEN">Open</option>
              <option value="RESOLVED">Resolved</option>
              <option value="DISMISSED">Dismissed</option>
            </select>

            <select
              aria-label="Filter by fault type"
              value={faultFilter}
              onChange={(e) => setFaultFilter(e.target.value)}
              className="min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900 bg-white focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 shrink-0"
            >
              <option value="ALL">All Types</option>
              <option value="FAULT">Faults</option>
              <option value="NOT_FAULT">General</option>
            </select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={fetchComplaints}
              disabled={loading}
              aria-label="Refresh complaints"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] p-0 shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            </Button>
          </search>

          {/* List */}
          {loading ? (
            <div className="text-center py-8 text-slate-400 text-xs">Loading complaints...</div>
          ) : complaints.length === 0 ? (
            <Card>
              <CardContent className="text-center py-10">
                <CheckCircle2 className="h-7 w-7 text-slate-300 mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-700">No complaints found</p>
                <p className="text-xs text-slate-400 mt-0.5">Everything looks clean or matches no filters.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {complaints.map((c) => (
                <Card
                  key={c.id}
                  className={`border-l-4 transition-colors hover:border-slate-300 ${
                    c.isAssemblyFault
                      ? "border-l-red-600"
                      : c.status === "OPEN"
                        ? "border-l-amber-500"
                        : c.status === "RESOLVED"
                          ? "border-l-green-600"
                          : "border-l-slate-300"
                  }`}
                >
                  <CardContent className="p-3.5 space-y-2.5">
                    {/* Top row: Badges + Action buttons */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[11px] font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded tabular-nums">
                          {c.ticketNo}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-white bg-slate-900 px-2 py-0.5 rounded tabular-nums">
                          {c.unit.unitCode}
                        </span>
                        {c.unit.soldAsBoxPiece && (
                          <span className="inline-flex items-center gap-1 rounded border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#1D4ED8]">
                            <Box className="h-3 w-3" aria-hidden="true" />
                            Box-Piece Carton
                          </span>
                        )}
                        <Badge
                          variant={
                            c.status === "OPEN"
                              ? "warning"
                              : c.status === "RESOLVED"
                                ? "success"
                                : "default"
                          }
                        >
                          {c.status}
                        </Badge>
                        {c.isAssemblyFault ? (
                          <Badge variant="danger" className="gap-1">
                            <ShieldAlert className="h-3 w-3" aria-hidden="true" /> Fault
                          </Badge>
                        ) : (
                          <Badge variant="default">General</Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        {canApproveFault && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openAttribution(c)}
                            className="min-h-[40px] sm:min-h-[32px] text-xs px-2.5 gap-1 border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                          >
                            <ShieldAlert className="h-3 w-3" aria-hidden="true" /> Attribute Fault
                          </Button>
                        )}
                        {canEditComplaint && c.status === "OPEN" && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleStatusChange(c.id, "RESOLVED")}
                            className="min-h-[40px] sm:min-h-[32px] text-xs px-2.5 bg-green-700 hover:bg-green-800 text-white gap-1"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" /> Resolve
                          </Button>
                        )}
                        {canEditComplaint && c.status === "OPEN" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatusChange(c.id, "DISMISSED")}
                            className="min-h-[40px] sm:min-h-[32px] text-xs px-2 text-slate-600"
                          >
                            Dismiss
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Product & Description */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 break-words">
                        {c.unit.product.name}
                        <span className="text-slate-500 font-normal text-[11px] ml-1.5">
                          ({c.unit.product.brand?.name || "BCH"})
                        </span>
                      </h4>
                      <p className="text-xs text-slate-700 mt-1.5 bg-slate-50 px-3 py-2 rounded-md border border-slate-200">
                        {c.description}
                      </p>
                    </div>

                    {/* Footer Meta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3 text-slate-400" aria-hidden="true" /> {c.customerName}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Phone className="h-3 w-3 text-slate-400" aria-hidden="true" /> {c.customerPhone}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Wrench className="h-3 w-3 text-slate-400" aria-hidden="true" />
                          <strong className="text-slate-700">{c.unit.assembledBy?.name || "Unknown"}</strong>
                        </span>
                        {c.isAssemblyFault && c.faultMechanic && (
                          <span className="text-red-700 font-semibold">
                            Fault: {c.faultMechanic.name}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                        <Calendar className="h-3 w-3" aria-hidden="true" />{" "}
                        {new Date(c.createdAt).toLocaleDateString("en-IN")}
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
        <div className="space-y-3">
          <div className="bg-[#14243b] text-white px-4 py-3 rounded-lg flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-bold">Mechanic Quality & Reliability Index</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Attributed build faults per mechanic from post-sale customer complaints.
              </p>
            </div>
            <Award className="h-5 w-5 text-amber-400 shrink-0" aria-hidden="true" />
          </div>

          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div
                tabIndex={0}
                role="region"
                aria-label="Mechanic quality audit table"
                className="overflow-x-auto focus-ring"
              >
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-[0.04em] font-semibold border-b border-slate-300">
                    <tr>
                      <th className="px-3.5 py-2.5">Mechanic</th>
                      <th className="px-3 py-2.5 text-right">Complaints</th>
                      <th className="px-3 py-2.5 text-right">Faults</th>
                      <th className="px-3.5 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {mechanicStats.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-8 text-slate-400 text-xs">
                          No mechanic complaint records yet.
                        </td>
                      </tr>
                    ) : (
                      mechanicStats.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              <div className="p-1 bg-slate-100 rounded-md shrink-0">
                                <User className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                              </div>
                              <span>{m.name}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold text-slate-700 tabular-nums">
                            {m.totalComplaints}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                                m.assemblyFaults > 0
                                  ? "bg-red-50 text-red-700 border border-red-200"
                                  : "bg-green-50 text-green-700 border border-green-200"
                              }`}
                            >
                              {m.assemblyFaults}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            {m.assemblyFaults === 0 ? (
                              <Badge variant="success">Flawless</Badge>
                            ) : m.assemblyFaults <= 2 ? (
                              <Badge variant="warning">Attention</Badge>
                            ) : (
                              <Badge variant="danger">High Faults</Badge>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Attribution Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-slate-300 max-w-sm w-full p-4 space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-red-600" aria-hidden="true" /> Quality Fault Attribution
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedComplaint(null)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 focus-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-900 break-words">{selectedComplaint.unit.product.name}</p>
                  <span className="font-mono text-[11px] font-bold text-white bg-slate-900 px-2 py-0.5 rounded shrink-0 tabular-nums">
                    {selectedComplaint.unit.unitCode}
                  </span>
                </div>
                <p className="text-slate-600 mt-1">&ldquo;{selectedComplaint.description}&rdquo;</p>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2.5 cursor-pointer min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={isFault}
                    onChange={(e) => setIsFault(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-slate-900"
                  />
                  <span className="text-xs font-semibold text-slate-900">
                    Confirm as Mechanic Assembly Fault
                  </span>
                </label>
                <p className="text-[11px] text-slate-500 pl-6">
                  Attributes this issue to faulty assembly or adjustment during workshop build.
                </p>
              </div>

              {isFault && (
                <div className="pt-1 pl-6 space-y-1">
                  <label htmlFor="fault-mechanic-select" className="block text-[11px] font-semibold text-slate-700">
                    Attributed Mechanic *
                  </label>
                  <select
                    id="fault-mechanic-select"
                    value={faultMechanicId}
                    onChange={(e) => setFaultMechanicId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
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

              {attrError && <p className="text-xs font-medium text-red-600">{attrError}</p>}
            </div>

            <div className="flex gap-2 pt-2.5 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedComplaint(null)}
                disabled={attributing}
                className="flex-1 min-h-[44px] sm:min-h-[36px] text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSaveAttribution}
                disabled={attributing}
                className="flex-1 min-h-[44px] sm:min-h-[36px] text-xs"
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
