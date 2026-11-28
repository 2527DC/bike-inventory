"use client";

import { useEffect, useState, useCallback } from "react";
import { RefreshCw, CheckCircle2, Loader2 } from "lucide-react";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Job = {
  id: string;
  tokenNumber: string;
  status: string;
  jobType: string;
  bikeType: string;
  complaint: string | null;
  estimatedHrs: number;
  receivedAt: string;
  customer: { name: string; phone: string };
  mechanic: { name: string; emoji: string } | null;
};

type Mechanic = {
  id: string;
  name: string;
  emoji: string;
  _count: { assignedJobs: number };
};

export default function AssignPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMechanic, setSelectedMechanic] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);

  const fetchData = useCallback(async () => {
    const [jobsRes, mechRes] = await Promise.all([
      fetch("/api/services/jobs?includeDelivered=false"),
      fetch("/api/services/mechanics"),
    ]);
    if (jobsRes.ok) setJobs((await jobsRes.json()).jobs);
    if (mechRes.ok) setMechanics((await mechRes.json()).mechanics);
    setLoading(false);
  }, []);

  // Loads once on mount. The auto-refresh interval was removed along with the
  // scheduled jobs — use the refresh control instead.
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const unassignedJobs = jobs.filter((j) => !j.mechanic && j.status !== "DELIVERED");

  const handleAssign = async (jobId: string, mechanicId: string) => {
    setAssigning(true);
    await fetch("/api/services/jobs/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, mechanicId }),
    });
    setAssigning(false);
    fetchData();
  };

  // Mechanic workload
  const mechWorkload = mechanics.map((m) => {
    const mechJobs = jobs.filter(
      (j) => j.mechanic?.name === m.name && j.status !== "DELIVERED"
    );
    const totalHrs = mechJobs.reduce((sum, j) => sum + j.estimatedHrs, 0);
    return { ...m, activeJobs: mechJobs.length, totalHrs };
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" aria-label="Loading mechanic workload" />
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-24 max-w-4xl">
      <WorkbenchHeader
        backHref="/services/supervisor"
        backLabel="Supervisor Queue"
        eyebrow="Dispatch & Workload"
        title="Assign Mechanics"
        badge={
          <Badge variant={unassignedJobs.length > 0 ? "warning" : "success"} className="tabular-nums">
            {unassignedJobs.length} unassigned
          </Badge>
        }
        subtitle="Select a mechanic below, then assign incoming jobs based on bay capacity"
        actions={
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
        }
      />

      {/* Mechanic selector */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600 mb-2.5">
          Select Mechanic
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {mechWorkload.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() =>
                setSelectedMechanic(selectedMechanic === m.id ? null : m.id)
              }
              className={`min-h-[104px] rounded-lg p-3.5 flex flex-col items-center justify-center gap-1 transition-colors border focus-ring ${
                selectedMechanic === m.id
                  ? "border-slate-900 ring-2 ring-slate-900 bg-slate-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <span className="text-2xl" aria-hidden="true">{m.emoji}</span>
              <span className="font-bold text-sm text-slate-900 text-center">{m.name}</span>
              <span className="text-xs text-slate-500 tabular-nums">
                {m.activeJobs} job{m.activeJobs !== 1 ? "s" : ""}
              </span>
              <span
                className={`text-xs font-bold tabular-nums ${
                  m.totalHrs > 6
                    ? "text-red-600"
                    : m.totalHrs > 4
                      ? "text-amber-600"
                      : "text-green-700"
                }`}
              >
                {m.totalHrs.toFixed(1)}h / 8h
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Unassigned jobs */}
      {unassignedJobs.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <CheckCircle2 className="h-9 w-9 text-green-600 mx-auto mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-700">All jobs assigned!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-[0.04em] text-slate-600">
            Unassigned Jobs
          </h2>
          {unassignedJobs.map((job) => {
            const timeSince = Math.floor(
              (Date.now() - new Date(job.receivedAt).getTime()) / 60000
            );
            const timeStr =
              timeSince < 60
                ? `${timeSince}m`
                : `${Math.floor(timeSince / 60)}h ${timeSince % 60}m`;

            return (
              <Card key={job.id} className="border-l-4 border-l-amber-500">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono font-bold text-base sm:text-lg text-slate-900 tabular-nums">
                      {job.tokenNumber}
                    </span>
                    <span className="text-slate-500 text-xs font-medium tabular-nums">
                      🕐 {timeStr}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 mb-0.5">{job.bikeType}</div>
                  <div className="text-xs sm:text-sm text-slate-600 mb-1">
                    {job.customer.name}
                  </div>
                  {job.complaint && (
                    <div className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-md px-2.5 py-1.5 mb-2">
                      {job.complaint}
                    </div>
                  )}
                  <div className="text-xs font-medium text-slate-500 mb-3 tabular-nums">
                    Est. {job.estimatedHrs}h
                  </div>

                  {selectedMechanic ? (
                    <Button
                      type="button"
                      onClick={() => handleAssign(job.id, selectedMechanic)}
                      disabled={assigning}
                      className="w-full min-h-[44px]"
                    >
                      {assigning
                        ? "Assigning..."
                        : `Assign to ${
                            mechanics.find((m) => m.id === selectedMechanic)
                              ?.emoji
                          } ${
                            mechanics.find((m) => m.id === selectedMechanic)
                              ?.name
                          }`}
                    </Button>
                  ) : (
                    <div className="w-full min-h-[44px] flex items-center justify-center bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-center rounded-lg text-xs sm:text-sm px-3">
                      Select a mechanic above first
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
