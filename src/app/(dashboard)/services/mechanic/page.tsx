"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, RefreshCw, Loader2, Wrench } from "lucide-react";
import JobCard from "@/components/services/JobCard";
import StatusFilter from "@/components/services/StatusFilter";
import PartsSelector from "@/components/services/PartsSelector";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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

export default function MechanicPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filter, setFilter] = useState<string | null>("RECEIVED");
  const [loading, setLoading] = useState(true);
  const [mechId, setMechId] = useState<string | null>(null);
  const [partsJobId, setPartsJobId] = useState<string | null>(null);
  const [partsInitialAmount, setPartsInitialAmount] = useState<number | null>(null);
  const [isHoldAction, setIsHoldAction] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Job[] | null>(null);

  // Fetch current user once
  useEffect(() => {
    fetch("/api/auth/me").then(async (res) => {
      if (res.ok) {
        const data = await res.json();
        if (data.user) setMechId(data.user.id);
      } else {
        const err = await res.json().catch(() => ({ error: "Failed to load user" }));
        setError(err.error || `Failed to load user (${res.status})`);
      }
    }).catch((e) => setError(`Network error: ${errorMessage(e)}`));
  }, []);

  const fetchJobs = useCallback(async () => {
    if (!mechId) return;
    try {
      const res = await fetch(`/api/services/jobs?includeDelivered=false&mechanicId=${mechId}`);
      if (res.ok) {
        setJobs((await res.json()).jobs);
      } else {
        const err = await res.json().catch(() => ({ error: "Failed to load jobs" }));
        setError(err.error || `Failed to load jobs (${res.status})`);
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    } finally {
      setLoading(false);
    }
  }, [mechId]);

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
      if (!res.ok) {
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
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Parts update failed" }));
        setError(err.error || `Parts update failed (${res.status})`);
      }
    } catch (e) {
      setError(`Network error: ${errorMessage(e)}`);
    }
    setPartsJobId(null);
    fetchJobs();
  };

  const counts: Record<string, number> = {};
  jobs.forEach((j) => {
    counts[j.status] = (counts[j.status] || 0) + 1;
  });

  // When searching, use server-side results (includes delivered)
  const filtered = search.trim().length >= 2 && searchResults
    ? searchResults
    : filter ? jobs.filter((j) => j.status === filter) : jobs;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" aria-label="Loading mechanic queue" />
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
        eyebrow="Mechanic Workbench"
        title="My Assigned Jobs"
        badge={
          <Badge variant="default" className="tabular-nums">
            {filtered.length} job{filtered.length !== 1 ? "s" : ""}
          </Badge>
        }
        subtitle="Active repair queue, parts requests, and status updates"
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

      {/* Ready bikes not picked up — alert */}
      {(() => {
        const readyCount = jobs.filter((j) => j.status === "READY").length;
        if (readyCount === 0) return null;
        return (
          <button
            type="button"
            onClick={() => setFilter("READY")}
            className="w-full bg-amber-50 border border-amber-300 border-l-4 border-l-amber-600 text-amber-900 rounded-lg p-3 text-left hover:bg-amber-100/70 transition-colors focus-ring"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-xs sm:text-sm tabular-nums">
                  📞 {readyCount} bike{readyCount > 1 ? "s" : ""} ready — not picked up
                </div>
                <div className="text-xs text-amber-800 mt-0.5">
                  Tap to view · Inform staff to clear deliveries
                </div>
              </div>
              <span className="text-xs font-bold text-amber-800 shrink-0">View →</span>
            </div>
          </button>
        );
      })()}

      <search aria-label="Search and filter assigned jobs" className="space-y-2.5">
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

        <StatusFilter selected={filter} onChange={setFilter} counts={counts} hideEmpty />
      </search>

      <div>
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Wrench className="h-8 w-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-500">No jobs here!</p>
            </CardContent>
          </Card>
        ) : (
          filtered.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onStatusChange={handleStatusChange}
              onRefresh={fetchJobs}
              onAddParts={(id, amt) => { setPartsJobId(id); setPartsInitialAmount(amt); setIsHoldAction(false); }}
              largePhotos
              hideDeliverFlow
            />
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
