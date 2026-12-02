"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, RefreshCw, Loader2, Inbox } from "lucide-react";
import { JOB_STATUS, JOB_TYPE } from "@/lib/services/constants";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Job = {
  id: string;
  tokenNumber: string;
  status: string;
  jobType: string;
  bikeType: string;
  complaint: string | null;
  partsNeeded: string | null;
  amount: number | null;
  isEcycle: boolean;
  priority: number;
  receivedAt: string;
  customer: { name: string; phone: string };
  mechanic: { name: string; emoji: string } | null;
};

export default function UpdatesPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch("/api/services/jobs?includeDelivered=false");
      if (res.ok) setJobs((await res.json()).jobs);
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  // Loads once on mount. The auto-refresh interval was removed along with the
  // scheduled jobs — use the refresh control instead.
  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Filter
  let filtered = jobs;
  if (statusFilter) {
    filtered = filtered.filter((j) => j.status === statusFilter);
  }
  if (search.trim()) {
    const q = search.toLowerCase();
    filtered = filtered.filter((j) =>
      j.tokenNumber.toLowerCase().includes(q) ||
      j.customer.name.toLowerCase().includes(q) ||
      j.customer.phone.includes(q)
    );
  }

  // Counts
  const counts: Record<string, number> = {};
  jobs.forEach((j) => { counts[j.status] = (counts[j.status] || 0) + 1; });

  const timeSince = (date: string) => {
    const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" aria-label="Loading service updates" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      <WorkbenchHeader
        eyebrow="Live Status Board"
        title="Service Updates"
        badge={
          <Badge variant="default" className="tabular-nums">
            {jobs.length} active
          </Badge>
        }
        subtitle="Read-only live workshop board for counter enquiries"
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

      <search aria-label="Search and filter service updates" className="space-y-2.5">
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

        {/* Status filter pills */}
        <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
          <button
            type="button"
            onClick={() => setStatusFilter(null)}
            className={`shrink-0 min-h-[40px] sm:min-h-[34px] px-3.5 rounded-full text-xs font-semibold border transition-colors tabular-nums focus-ring ${
              !statusFilter
                ? "bg-[#185ad8] text-white border-[#185ad8]"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            All ({jobs.length})
          </button>
          {Object.entries(JOB_STATUS).filter(([key]) => key !== "DELIVERED").map(([key, config]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(statusFilter === key ? null : key)}
              className={`shrink-0 min-h-[40px] sm:min-h-[34px] px-3.5 rounded-full text-xs font-semibold border transition-colors tabular-nums focus-ring ${
                statusFilter === key
                  ? "bg-[#185ad8] text-white border-[#185ad8]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {config.emoji} {config.label} ({counts[key] || 0})
            </button>
          ))}
        </div>
      </search>

      {/* Job cards — view only, no actions */}
      <div>
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Inbox className="h-8 w-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-500">
                {search ? "No matching jobs" : "No active jobs"}
              </p>
            </CardContent>
          </Card>
        ) : (
          filtered.map((job) => {
            const sc = JOB_STATUS[job.status as keyof typeof JOB_STATUS];
            const tc = JOB_TYPE[job.jobType as keyof typeof JOB_TYPE];
            return (
              <div
                key={job.id}
                className="rounded-lg border border-slate-200 border-l-4 bg-white p-4 mb-3"
                style={{ borderLeftColor: sc?.hex || "#94a3b8" }}
              >
                {/* Token + Status */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg" aria-hidden="true">{tc?.emoji || "🔧"}</span>
                    <span className="font-mono font-bold text-base sm:text-lg text-slate-900 tabular-nums">
                      {job.tokenNumber}
                    </span>
                    {job.priority > 0 && (
                      <Badge variant="danger" className="text-[10px]">Priority</Badge>
                    )}
                  </div>
                  <span
                    className={`inline-flex min-h-[24px] items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold text-white ${
                      sc?.color || "bg-slate-500"
                    }`}
                  >
                    {sc?.emoji} {sc?.label}
                  </span>
                </div>

                {/* Details */}
                <div className="mb-2.5 space-y-0.5">
                  <div className="text-sm sm:text-base font-bold text-slate-900">{job.bikeType}</div>
                  <div className="text-xs sm:text-sm text-slate-600">{job.customer.name}</div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    📞 {job.customer.phone !== "0000000000" ? job.customer.phone : "Walk-in"}
                  </div>
                  {job.complaint && (
                    <div className="text-slate-600 text-xs bg-slate-50 border border-slate-100 rounded-md px-2.5 py-1.5 mt-1">
                      {job.complaint}
                    </div>
                  )}
                  {job.partsNeeded && (
                    <div className="text-slate-700 text-xs mt-1 font-medium tabular-nums">
                      Parts: {job.partsNeeded}
                    </div>
                  )}
                </div>

                {/* Amount */}
                {job.amount != null && job.amount > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.04em] text-slate-500">Amount</span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      ₹{job.amount.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                {/* Bottom: mechanic + time */}
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-2 flex-wrap">
                    {job.mechanic ? (
                      <span className="bg-slate-100 border border-slate-200 text-slate-800 font-semibold px-2.5 py-0.5 rounded-full">
                        {job.mechanic.emoji} {job.mechanic.name}
                      </span>
                    ) : (
                      <span className="bg-red-50 border border-red-200 text-red-700 font-semibold px-2.5 py-0.5 rounded-full">
                        Unassigned
                      </span>
                    )}
                    {job.isEcycle && <Badge variant="info">E-Cycle</Badge>}
                  </div>
                  <span className="text-slate-500 tabular-nums">{timeSince(job.receivedAt)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
