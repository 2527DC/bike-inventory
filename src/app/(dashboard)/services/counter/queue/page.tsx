"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, RefreshCw, Loader2, Inbox } from "lucide-react";
import JobCard from "@/components/services/JobCard";
import StatusFilter from "@/components/services/StatusFilter";
import PartsSelector from "@/components/services/PartsSelector";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getWhatsAppUrl, getInwardWhatsAppUrl } from "@/lib/services/whatsapp";
import { JOB_TYPE } from "@/lib/services/constants";
import { errorMessage } from "@/lib/utils";

const PAID_TYPES = ["RSVC", "SND", "ECYC"];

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

export default function QueuePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [filter, setFilter] = useState<string | null>("RECEIVED");
  const [loading, setLoading] = useState(true);
  const [partsJobId, setPartsJobId] = useState<string | null>(null);
  const [partsInitialAmount, setPartsInitialAmount] = useState<number | null>(null);
  const [isHoldAction, setIsHoldAction] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [assigningJob, setAssigningJob] = useState<string | null>(null);
  const [sentJobIds, setSentJobIds] = useState<Set<string>>(new Set());
  const [searchResults, setSearchResults] = useState<Job[] | null>(null);
  const [dateRange, setDateRange] = useState<"today" | "yesterday" | "3days" | "custom" | "all">("all");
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
      const d = fmt(y);
      return `&from=${d}&to=${d}`;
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

  const fetchJobs = useCallback(async () => {
    try {
      const dateParams = getDateParams();
      const [jobsRes, mechRes, notifRes] = await Promise.all([
        fetch(`/api/services/jobs?includeDelivered=false${dateParams}`),
        fetch("/api/services/mechanics"),
        fetch("/api/services/notifications?limit=500"),
      ]);
      if (jobsRes.ok) setJobs((await jobsRes.json()).jobs);
      else {
        const err = await jobsRes.json().catch(() => ({ error: "Failed to load jobs" }));
        setError(err.error || `Failed to load jobs (${jobsRes.status})`);
      }
      if (mechRes.ok) setMechanics((await mechRes.json()).mechanics);
      if (notifRes.ok) {
        const notifs = (await notifRes.json()).notifications as { jobId: string; messageType: string }[];
        setSentJobIds(new Set(notifs.filter((n) => n.messageType === "INWARD").map((n) => n.jobId)));
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    setLoading(false);
  }, [getDateParams]);

  // Loads once on mount. The auto-refresh interval was removed along with the
  // scheduled jobs — use the refresh control instead.
  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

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
        if (waUrl) window.open(waUrl, "_blank");
      } else {
        const err = await res.json().catch(() => ({ error: "Status update failed" }));
        setError(err.error || `Status update failed (${res.status})`);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    fetchJobs();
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
          if (waUrl) window.open(waUrl, "_blank");
        }
      } else {
        const err = await res.json().catch(() => ({ error: "Parts update failed" }));
        setError(err.error || `Parts update failed (${res.status})`);
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    setPartsJobId(null);
    fetchJobs();
  };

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
    fetchJobs();
  };

  const counts: Record<string, number> = {};
  jobs.forEach((j) => {
    counts[j.status] = (counts[j.status] || 0) + 1;
  });

  // Compute overdue
  const now = new Date();
  const todayStart = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  todayStart.setHours(0, 0, 0, 0);
  const overdueJobs = jobs.filter((j) => j.promisedAt && j.status !== "DELIVERED" && new Date(j.promisedAt) < todayStart);
  counts["OVERDUE"] = overdueJobs.length;

  // Paid service jobs just inwarded with no WhatsApp quote sent
  const pendingWA = jobs.filter((j) =>
    PAID_TYPES.includes(j.jobType) &&
    j.status === "RECEIVED" &&
    j.customer.phone !== "0000000000" &&
    !sentJobIds.has(j.id)
  );

  // When searching, use server-side results (includes delivered)
  const filtered = search.trim().length >= 2 && searchResults
    ? searchResults
    : filter === "OVERDUE" ? overdueJobs
    : filter === "WA_PENDING" ? pendingWA
    : filter ? jobs.filter((j) => j.status === filter) : jobs;

  // Group by status for queue view
  const readyJobs = filtered.filter((j) => j.status === "READY");
  const otherJobs = filtered.filter((j) => j.status !== "READY");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" aria-label="Loading service queue" />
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
        eyebrow="Workshop Operations"
        title="Service Queue"
        subtitle={`${jobs.length} active · ${readyJobs.length} ready for pickup`}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchJobs()}
            className="min-h-[44px] sm:min-h-[36px] gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        }
      />

      <search aria-label="Search and filter service queue" className="space-y-2.5">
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
                    ? "bg-[#185ad8] text-white border-[#185ad8]"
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

        {/* Pending WhatsApp alert — tap to filter */}
        {pendingWA.length > 0 && (
          <button
            type="button"
            onClick={() => setFilter(filter === "WA_PENDING" ? null : "WA_PENDING")}
            className="w-full bg-amber-50 border border-amber-300 border-l-4 border-l-amber-600 text-amber-900 rounded-lg p-3 text-left transition-colors hover:bg-amber-100/70 focus-ring"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-xs sm:text-sm tabular-nums">
                  📱 {pendingWA.length} WhatsApp quote{pendingWA.length > 1 ? "s" : ""} pending
                </div>
                <div className="text-xs text-amber-800 mt-0.5">
                  {filter === "WA_PENDING" ? "Tap to show all jobs" : "Tap to see which tickets"}
                </div>
              </div>
              <span className="text-sm font-bold text-amber-800">
                {filter === "WA_PENDING" ? "Clear ✕" : "Filter →"}
              </span>
            </div>
          </button>
        )}

        <StatusFilter selected={filter} onChange={setFilter} counts={counts} hideEmpty />
      </search>

      <div className="flex items-center justify-between text-xs font-semibold text-slate-500 tabular-nums">
        <span>
          Showing {filtered.length} job{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Assign mechanic overlay */}
      {assigningJob && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-end sm:items-center sm:justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-lg border border-slate-300 w-full sm:max-w-md p-5 max-h-[70vh] overflow-y-auto shadow-xl pb-safe">
            <h3 className="text-base font-bold text-slate-900 mb-3">Assign / Reassign Mechanic</h3>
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

      {/* Ready for pickup — highlighted */}
      {!filter && readyJobs.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-green-700 tabular-nums">
            Ready for Pickup ({readyJobs.length})
          </h2>
          {readyJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onStatusChange={handleStatusChange}
              onRefresh={fetchJobs}
              onAddParts={(id, amt) => { setPartsJobId(id); setPartsInitialAmount(amt); setIsHoldAction(false); }}
              largePhotos
              readyBikeCount={counts["READY"] || 0}
            />
          ))}
        </div>
      )}

      {/* Other jobs */}
      <div>
        {!filter && readyJobs.length > 0 && otherJobs.length > 0 && (
          <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600 mb-2 tabular-nums">
            In Progress ({otherJobs.length})
          </h2>
        )}
        {(filter ? filtered : otherJobs).length === 0 && readyJobs.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Inbox className="h-8 w-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-500">Queue is empty!</p>
            </CardContent>
          </Card>
        ) : (
          (filter ? filtered : otherJobs).map((job) => (
            <div key={job.id}>
              <JobCard
                job={job}
                onStatusChange={handleStatusChange}
                onRefresh={fetchJobs}
                onAddParts={(id, amt) => { setPartsJobId(id); setPartsInitialAmount(amt); setIsHoldAction(false); }}
                largePhotos
                readyBikeCount={counts["READY"] || 0}
              />
              {/* WhatsApp quote not sent — for paid services */}
              {PAID_TYPES.includes(job.jobType) && !sentJobIds.has(job.id) && job.customer.phone !== "0000000000" && job.status === "RECEIVED" && (
                <button
                  type="button"
                  onClick={() => {
                    const typeLabel = JOB_TYPE[job.jobType as keyof typeof JOB_TYPE]?.label || job.jobType;
                    const items = job.partsNeeded ? job.partsNeeded.split(", ").map((s) => `• ${s}`).join("\n") : null;
                    const waUrl = getInwardWhatsAppUrl(job.customer.phone, job.customer.name, job.tokenNumber, typeLabel, job.amount, items, job.promisedAt);
                    if (waUrl) {
                      window.open(waUrl, "_blank");
                      fetch("/api/services/notifications", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ jobId: job.id, tokenNumber: job.tokenNumber, customerPhone: job.customer.phone, customerName: job.customer.name, messageType: "INWARD" }),
                      }).then(() => setSentJobIds((prev) => new Set(prev).add(job.id))).catch(() => {});
                    }
                  }}
                  className="w-full min-h-[44px] -mt-2 mb-2 py-2.5 bg-[#865400] hover:bg-[#6e4500] text-white font-semibold rounded-lg text-xs sm:text-sm transition-colors focus-ring"
                >
                  WhatsApp Quote Not Sent — Tap to Send
                </button>
              )}
              {/* Reassign button for pending jobs */}
              {(job.status === "RECEIVED" || job.status === "PARTS_NEEDED") && (
                <button
                  type="button"
                  onClick={() => setAssigningJob(job.id)}
                  className="w-full min-h-[44px] -mt-2 mb-3 py-2 bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-900 font-semibold rounded-lg text-xs sm:text-sm transition-colors focus-ring"
                >
                  {job.mechanic ? `Reassign (${job.mechanic.emoji} ${job.mechanic.name})` : "Assign Mechanic"}
                </button>
              )}
            </div>
          ))
        )}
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
