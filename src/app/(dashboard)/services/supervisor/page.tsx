"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, RefreshCw, Loader2, CheckSquare, Users } from "lucide-react";
import JobCard from "@/components/services/JobCard";
import StatusFilter from "@/components/services/StatusFilter";
import PartsSelector from "@/components/services/PartsSelector";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getWhatsAppUrl } from "@/lib/services/whatsapp";
import { errorMessage } from "@/lib/utils";

type Job = {
  id: string;
  tokenNumber: string;
  status: string;
  jobType: string;
  bikeType: string;
  complaint: string | null;
  partsNeeded: string | null;
  holdReason: string | null;
  promisedAt: string | null;
  estimatedHrs: number;
  amount: number | null;
  isEcycle: boolean;
  priority: number;
  receivedAt: string;
  photos?: string[];
  customer: { name: string; phone: string };
  mechanic: { name: string; emoji: string } | null;
};

type Mechanic = {
  id: string;
  name: string;
  emoji: string;
  _count: { assignedJobs: number };
};

export default function SupervisorPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [filter, setFilter] = useState<string | null>("RECEIVED");
  const [assigningJob, setAssigningJob] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [partsJobId, setPartsJobId] = useState<string | null>(null);
  const [partsInitialAmount, setPartsInitialAmount] = useState<number | null>(null);
  const [isHoldAction, setIsHoldAction] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Job[] | null>(null);
  const [bulkMode, setBulkMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [dateRange, setDateRange] = useState<"all" | "today" | "yesterday" | "3days" | "custom">("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const getDateParams = useCallback(() => {
    const todayIST = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (dateRange === "today") {
      const d = fmt(todayIST);
      return `&from=${d}&to=${d}`;
    }
    if (dateRange === "yesterday") {
      const y = new Date(todayIST); y.setDate(y.getDate() - 1);
      return `&from=${fmt(y)}&to=${fmt(y)}`;
    }
    if (dateRange === "3days") {
      const y = new Date(todayIST); y.setDate(y.getDate() - 2);
      return `&from=${fmt(y)}&to=${fmt(todayIST)}`;
    }
    if (dateRange === "custom" && customFrom) {
      return `&from=${customFrom}${customTo ? `&to=${customTo}` : ""}`;
    }
    return "";
  }, [dateRange, customFrom, customTo]);

  // Fetch ALL jobs (no search param — search is client-side for consistent counts)
  const fetchData = useCallback(async () => {
    try {
      const dateParams = getDateParams();
      const [jobsRes, mechRes] = await Promise.all([
        fetch(`/api/services/jobs?includeDelivered=false${dateParams}`),
        fetch("/api/services/mechanics"),
      ]);
      if (jobsRes.ok) setJobs((await jobsRes.json()).jobs);
      else {
        const err = await jobsRes.json().catch(() => ({ error: "Failed to load jobs" }));
        setError(err.error || `Failed to load jobs (${jobsRes.status})`);
      }
      if (mechRes.ok) setMechanics((await mechRes.json()).mechanics);
      else {
        const err = await mechRes.json().catch(() => ({ error: "Failed to load mechanics" }));
        setError(err.error || `Failed to load mechanics (${mechRes.status})`);
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    setLoading(false);
  }, [getDateParams]);

  // Loads once on mount. The auto-refresh interval was removed along with the
  // scheduled jobs — use the refresh control instead.
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Server-side search — finds delivered jobs too
  useEffect(() => {
    if (search.trim().length < 2) { setSearchResults(null); return; }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/services/jobs?includeDelivered=true&search=${encodeURIComponent(search.trim())}`);
        if (res.ok) setSearchResults((await res.json()).jobs);
      } catch { /* ignore */ }
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const handleAssign = async (jobId: string, mechanicId: string) => {
    try {
      const res = await fetch("/api/services/jobs/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, mechanicId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Assign failed" }));
        setError(err.error || `Assign failed (${res.status})`);
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    setAssigningJob(null);
    fetchData();
  };

  const logNotification = async (job: { id: string; tokenNumber: string; customer: { name: string; phone: string } }, messageType: string) => {
    try {
      await fetch("/api/services/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          tokenNumber: job.tokenNumber,
          customerPhone: job.customer.phone,
          customerName: job.customer.name,
          messageType,
        }),
      });
    } catch { /* non-critical */ }
  };

  const handleStatusChange = async (jobId: string, newStatus: string) => {
    if (newStatus === "PARTS_NEEDED") {
      const job = jobs.find((j) => j.id === jobId);
      setPartsJobId(jobId);
      setPartsInitialAmount(job?.amount ?? null);
      setIsHoldAction(true);
      return;
    }
    try {
      const res = await fetch("/api/services/jobs/update-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, newStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        const waUrl = getWhatsAppUrl(data.job.customer.phone, newStatus, data.job.customer.name, data.job.tokenNumber);
        if (waUrl) {
          window.open(waUrl, "_blank");
          logNotification(data.job, newStatus);
        }
      } else {
        const err = await res.json().catch(() => ({ error: "Status update failed" }));
        setError(err.error || `Status update failed (${res.status})`);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    fetchData();
  };

  const handlePartsConfirm = async (partsText: string, totalAmount: number, holdReason?: string) => {
    if (!partsJobId) return;
    try {
      const res = await fetch("/api/services/jobs/update-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isHoldAction
            ? { jobId: partsJobId, newStatus: "PARTS_NEEDED", partsNeeded: partsText, amount: totalAmount, holdReason }
            : { jobId: partsJobId, billUpdateOnly: true, partsNeeded: partsText, amount: totalAmount }
        ),
      });
      if (res.ok) {
        const data = await res.json();
        if (isHoldAction) {
          const items = data.job.partsNeeded ? data.job.partsNeeded.split(", ").map((s: string) => `• ${s}`).join("\n") : null;
          const waUrl = getWhatsAppUrl(data.job.customer.phone, "PARTS_NEEDED", data.job.customer.name, data.job.tokenNumber, { amount: data.job.amount, items });
          if (waUrl) {
            window.open(waUrl, "_blank");
            logNotification(data.job, "PARTS_NEEDED");
          }
        }
      } else {
        const err = await res.json().catch(() => ({ error: "Parts update failed" }));
        setError(err.error || `Parts update failed (${res.status})`);
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    setPartsJobId(null);
    fetchData();
  };

  const handleBulkUpdate = async (newStatus: string) => {
    if (selected.size === 0) return;
    setBulkLoading(true);
    try {
      const res = await fetch("/api/services/jobs/bulk-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobIds: Array.from(selected), newStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.skipped > 0) {
          setError(`Updated ${data.updated}, skipped ${data.skipped}: ${data.invalidTokens.join(", ")}`);
        }
      } else {
        const err = await res.json().catch(() => ({ error: "Bulk update failed" }));
        setError(err.error || `Bulk update failed (${res.status})`);
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    setSelected(new Set());
    setBulkMode(false);
    setBulkLoading(false);
    fetchData();
  };

  const toggleSelect = (jobId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(jobId)) next.delete(jobId);
      else next.add(jobId);
      return next;
    });
  };

  const selectAll = () => {
    setSelected(new Set(filtered.map((j) => j.id)));
  };

  const counts: Record<string, number> = {};
  jobs.forEach((j) => { counts[j.status] = (counts[j.status] || 0) + 1; });

  // Compute overdue count
  const now = new Date();
  const todayStart = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  todayStart.setHours(0, 0, 0, 0);
  const overdueJobs = jobs.filter((j) => j.promisedAt && j.status !== "DELIVERED" && new Date(j.promisedAt) < todayStart);
  counts["OVERDUE"] = overdueJobs.length;

  // When searching, use server-side results (includes delivered)
  const filtered = search.trim().length >= 2 && searchResults
    ? searchResults
    : filter === "OVERDUE" ? overdueJobs
    : filter ? jobs.filter((j) => j.status === filter) : jobs;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" aria-label="Loading supervisor queue" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      {error && (
        <div className="bg-red-50 border border-red-200 border-l-4 border-l-red-600 rounded-lg p-3 flex items-start gap-2">
          <span className="text-red-800 text-xs sm:text-sm font-semibold flex-1">{error}</span>
          <button type="button" aria-label="Dismiss error" onClick={() => setError(null)} className="text-red-600 font-bold text-xs px-1">✕</button>
        </div>
      )}

      <WorkbenchHeader
        eyebrow="Workshop Supervision"
        title="Supervisor Queue"
        subtitle={`${filtered.length} job${filtered.length !== 1 ? "s" : ""} in current view — assign mechanics and batch-update statuses`}
        actions={
          <>
            <Link href="/services/supervisor/assign">
              <Button type="button" variant="outline" size="sm" className="min-h-[44px] sm:min-h-[36px] gap-1.5">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Assign Board</span>
              </Button>
            </Link>
            <Button
              type="button"
              variant={bulkMode ? "default" : "outline"}
              size="sm"
              onClick={() => { setBulkMode(!bulkMode); setSelected(new Set()); }}
              className="min-h-[44px] sm:min-h-[36px] gap-1.5"
            >
              <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bulk</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fetchData()}
              className="min-h-[44px] sm:min-h-[36px] gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          </>
        }
      />

      <search aria-label="Search and filter supervisor queue" className="space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search token, name, or phone..."
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="pl-9 min-h-[44px] sm:min-h-[40px]"
          />
        </div>

        {/* Date filter */}
        <div>
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
            {([
              ["all", "All"],
              ["today", "Today"],
              ["yesterday", "Yesterday"],
              ["3days", "3 Days"],
              ["custom", "Custom"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDateRange(key)}
                className={`shrink-0 min-h-[40px] sm:min-h-[32px] px-3 rounded-full text-xs font-semibold border transition-colors focus-ring ${
                  dateRange === key
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {dateRange === "custom" && (
            <div className="flex gap-2 mt-2">
              <input
                type="date"
                aria-label="From date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="flex-1 min-h-[44px] sm:min-h-[38px] border border-slate-300 bg-white rounded-lg px-3 text-xs sm:text-sm tabular-nums focus:border-slate-900 focus:outline-none"
              />
              <input
                type="date"
                aria-label="To date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="flex-1 min-h-[44px] sm:min-h-[38px] border border-slate-300 bg-white rounded-lg px-3 text-xs sm:text-sm tabular-nums focus:border-slate-900 focus:outline-none"
              />
            </div>
          )}
        </div>

        <StatusFilter selected={filter} onChange={setFilter} counts={counts} hideEmpty />
      </search>

      {/* Bulk action bar */}
      {bulkMode && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-blue-900 tabular-nums">{selected.size} selected</span>
            <button
              type="button"
              onClick={selectAll}
              className="min-h-[36px] px-2 text-xs font-semibold text-blue-700 underline focus-ring"
            >
              Select All ({filtered.length})
            </button>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={() => handleBulkUpdate("READY")}
              disabled={selected.size === 0 || bulkLoading}
              className="flex-1 min-h-[44px] bg-green-700 hover:bg-green-800 text-white"
            >
              {bulkLoading ? "..." : "✅ Mark Ready"}
            </Button>
            <Button
              type="button"
              onClick={() => handleBulkUpdate("PARTS_NEEDED")}
              disabled={selected.size === 0 || bulkLoading}
              className="flex-1 min-h-[44px] bg-amber-600 hover:bg-amber-700 text-white"
            >
              {bulkLoading ? "..." : "⏸️ Hold"}
            </Button>
          </div>
        </div>
      )}

      {/* Assign overlay */}
      {assigningJob && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-end sm:items-center sm:justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-lg border border-slate-300 w-full sm:max-w-md p-5 max-h-[70vh] overflow-y-auto shadow-xl pb-safe">
            <h3 className="text-base font-bold text-slate-900 mb-3">Assign to Mechanic</h3>
            <div className="grid grid-cols-3 gap-2.5">
              {mechanics.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleAssign(assigningJob, m.id)}
                  className="min-h-[88px] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg p-3 flex flex-col items-center justify-center gap-1 transition-colors focus-ring"
                >
                  <span className="text-2xl" aria-hidden="true">{m.emoji}</span>
                  <span className="font-bold text-xs text-slate-900 text-center">{m.name}</span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{m._count.assignedJobs} jobs</span>
                </button>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAssigningJob(null)}
              className="w-full mt-4 min-h-[44px]"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Jobs */}
      <div>
        {filtered.map((job) => (
          <div key={job.id}>
            {bulkMode && (
              <label className="flex items-center gap-3 min-h-[44px] mb-1 px-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selected.has(job.id)}
                  onChange={() => toggleSelect(job.id)}
                  className="w-5 h-5 rounded accent-slate-900"
                />
                <span className="text-xs font-mono font-bold text-slate-700 tabular-nums">{job.tokenNumber}</span>
              </label>
            )}
            <JobCard job={job} onStatusChange={handleStatusChange} onRefresh={fetchData} onAddParts={(id, amt) => { setPartsJobId(id); setPartsInitialAmount(amt); setIsHoldAction(false); }} largePhotos showUndo readyBikeCount={counts["READY"] || 0} />
            {!job.mechanic && (
              <button
                type="button"
                onClick={() => setAssigningJob(job.id)}
                className="w-full min-h-[44px] -mt-2 mb-3 py-2 bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-900 font-semibold rounded-lg text-xs sm:text-sm transition-colors focus-ring"
              >
                Tap to Assign Mechanic
              </button>
            )}
          </div>
        ))}
      </div>

      {partsJobId && (
        <PartsSelector
          initialAmount={partsInitialAmount}
          onConfirm={handlePartsConfirm}
          onCancel={() => { setPartsJobId(null); setIsHoldAction(false); }}
          isHold={isHoldAction}
        />
      )}
    </div>
  );
}
