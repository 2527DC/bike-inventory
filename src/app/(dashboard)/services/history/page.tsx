"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, Loader2, Inbox } from "lucide-react";
import JobCard from "@/components/services/JobCard";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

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
  workDone: string | null;
  estimatedHrs: number;
  amount: number | null;
  isEcycle: boolean;
  priority: number;
  receivedAt: string;
  deliveredAt: string | null;
  photos?: string[];
  customer: { name: string; phone: string };
  mechanic: { name: string; emoji: string } | null;
};

export default function HistoryPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<"today" | "yesterday" | "3days" | "month" | "custom" | "all">("today");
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
    if (dateRange === "month") {
      const y = new Date(todayIST); y.setDate(y.getDate() - 29);
      return `&from=${fmt(y)}&to=${fmt(todayIST)}`;
    }
    if (dateRange === "custom" && customFrom) {
      return `&from=${customFrom}${customTo ? `&to=${customTo}` : ""}`;
    }
    return "";
  }, [dateRange, customFrom, customTo]);

  const fetchJobs = useCallback(async () => {
    const dateParams = getDateParams();
    const res = await fetch(`/api/services/jobs?includeDelivered=true${dateParams}`);
    if (res.ok) setJobs((await res.json()).jobs);
    setLoading(false);
  }, [getDateParams]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const delivered = jobs.filter((j) => j.status === "DELIVERED");

  const filtered = search.trim()
    ? delivered.filter(
        (j) =>
          j.tokenNumber.toLowerCase().includes(search.toLowerCase()) ||
          j.customer.name.toLowerCase().includes(search.toLowerCase()) ||
          j.customer.phone.includes(search) ||
          j.bikeType.toLowerCase().includes(search.toLowerCase())
      )
    : delivered;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-7 w-7 animate-spin text-slate-400" aria-label="Loading job history" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      <WorkbenchHeader
        eyebrow="Workshop Archive"
        title="Job History"
        badge={
          <Badge variant="default" className="tabular-nums">
            {filtered.length} delivered
          </Badge>
        }
        subtitle="Completed and handed-over workshop service jobs"
      />

      <search aria-label="Search and filter job history" className="space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search token, name, phone, bike..."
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
              ["today", "Today"],
              ["yesterday", "Yesterday"],
              ["3days", "3 Days"],
              ["month", "1 Month"],
              ["custom", "Custom"],
              ["all", "All"],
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
      </search>

      <div>
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Inbox className="h-8 w-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-500">
                {search ? "No matching jobs" : "No delivered jobs in this period"}
              </p>
            </CardContent>
          </Card>
        ) : (
          filtered.map((job) => (
            <JobCard key={job.id} job={job} showActions={false} largePhotos />
          ))
        )}
      </div>
    </div>
  );
}
