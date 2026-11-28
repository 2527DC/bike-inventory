"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ListChecks, Loader2, PauseCircle, Pencil, Search, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";
import { usePermissions } from "@/lib/use-permissions";
import { HoldIssueChip, LevelChip, StarChip } from "./chips";
import { HOLD_ISSUE_LABEL, type AssemblyTask, type Mechanic, type ServiceAssemblyLogRef } from "./types";

const log = createLogger("assembly:tasks-tab");

interface TasksTabProps {
  /** Every task, ★ first (the API orders them, R20). */
  tasks: AssemblyTask[];
  mechanics: Mechanic[];
  serviceAssemblyLogs?: ServiceAssemblyLogRef[];
  loading: boolean;
  onChanged: () => void;
}

function statusVariant(status: AssemblyTask["status"]) {
  return status === "COMPLETED" ? "success" : status === "IN_PROGRESS" ? "info" : status === "ON_HOLD" ? "warning" : "default";
}

function heldSince(iso: string | null | undefined): string {
  if (!iso) return "—";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  const when = new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const ago = mins < 60 ? `${mins}m` : mins < 60 * 24 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${Math.floor(mins / 1440)}d`;
  return `${when} · ${ago}`;
}

/** Assembly Tasks — the supervisor's overview, held builds on top (Q5, Q6). */
export function TasksTab({ tasks, mechanics, serviceAssemblyLogs = [], loading, onChanged }: TasksTabProps) {
  const { can } = usePermissions();
  // Cosmetic — POST /api/vendor-issues re-checks vendor_issues.create.
  const mayRaiseVendorIssue = can("vendor_issues", "create");

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [mechanicFilter, setMechanicFilter] = useState<string>("ALL");
  const [outputPeriod, setOutputPeriod] = useState<"TODAY" | "7D" | "30D" | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const held = tasks.filter((t) => t.status === "ON_HOLD");

  const mechanicStats = useMemo(() => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const cutoffMs =
      outputPeriod === "TODAY"
        ? startOfToday.getTime()
        : outputPeriod === "7D"
          ? now - 7 * 86400000
          : outputPeriod === "30D"
            ? now - 30 * 86400000
            : 0;

    const map = new Map<
      string,
      {
        id: string;
        name: string;
        completed: number;
        serviceLogsCount: number;
        inProgress: number;
        onHold: number;
        pending: number;
      }
    >();
    for (const m of mechanics) {
      map.set(m.id, { id: m.id, name: m.name, completed: 0, serviceLogsCount: 0, inProgress: 0, onHold: 0, pending: 0 });
    }
    const completedUnitCodes = new Set<string>();
    for (const t of tasks) {
      const mId = t.assignedTo.id;
      let row = map.get(mId);
      if (!row) {
        row = { id: mId, name: t.assignedTo.name, completed: 0, serviceLogsCount: 0, inProgress: 0, onHold: 0, pending: 0 };
        map.set(mId, row);
      }
      if (t.status === "COMPLETED") {
        completedUnitCodes.add(t.unit.unitCode);
        const ts = t.completedAt ? new Date(t.completedAt).getTime() : new Date(t.assignedAt).getTime();
        if (ts >= cutoffMs) row.completed += 1;
      } else if (t.status === "IN_PROGRESS") {
        row.inProgress += 1;
      } else if (t.status === "ON_HOLD") {
        row.onHold += 1;
      } else if (t.status === "PENDING") {
        row.pending += 1;
      }
    }

    // Merge Service App AssemblyLog entries (avoiding double-count for auto-synced unit codes)
    for (const sl of serviceAssemblyLogs) {
      const ts = new Date(sl.createdAt).getTime();
      if (ts < cutoffMs) continue;
      let row = map.get(sl.mechanicId);
      if (!row) {
        row = {
          id: sl.mechanicId,
          name: sl.mechanic?.name || "Mechanic",
          completed: 0,
          serviceLogsCount: 0,
          inProgress: 0,
          onHold: 0,
          pending: 0,
        };
        map.set(sl.mechanicId, row);
      }
      row.serviceLogsCount += 1;
      const isAlreadyCountedFromTask =
        sl.notes && Array.from(completedUnitCodes).some((code) => sl.notes?.includes(`(${code})`));
      if (!isAlreadyCountedFromTask) {
        row.completed += 1;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.completed - a.completed || a.name.localeCompare(b.name));
  }, [tasks, mechanics, serviceAssemblyLogs, outputPeriod]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (mechanicFilter !== "ALL" && t.assignedTo.id !== mechanicFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = [t.unit.unitCode, t.unit.product.name, t.unit.product.brand.name, t.assignedTo.name].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, mechanicFilter, searchQuery]);

  return (
    <div role="tabpanel" className="space-y-4">
      {/* ── Held builds (Q6) ─────────────────────────────────────────── */}
      <section className="space-y-2" aria-labelledby="held-builds-title">
        <h2 id="held-builds-title" className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <PauseCircle className="h-4 w-4 text-amber-600" />
          Builds on hold
          {held.length > 0 && (
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">{held.length}</span>
          )}
        </h2>
        {loading && held.length === 0 ? (
          <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
        ) : held.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-400">
            No build is on hold.
          </div>
        ) : (
          <ul className="space-y-2">
            {held.map((t) => (
              <HeldBuildRow key={t.id} task={t} mayRaiseVendorIssue={mayRaiseVendorIssue} onChanged={onChanged} />
            ))}
          </ul>
        )}
      </section>

      {/* ── Mechanic Assembly Output (INV-040) ───────────────────────── */}
      <section className="space-y-2" aria-labelledby="mechanic-output-title">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 id="mechanic-output-title" className="text-sm font-bold text-slate-900">
              Assembly Output by Mechanic
            </h2>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              Synced with Service App
            </span>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
            {([
              ["TODAY", "Today"],
              ["7D", "7 Days"],
              ["30D", "30 Days"],
              ["ALL", "All Time"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setOutputPeriod(key)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  outputPeriod === key ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {mechanicStats.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-center text-xs text-slate-400">
            No mechanics assigned yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {mechanicStats.map((m) => {
              const active = mechanicFilter === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMechanicFilter(active ? "ALL" : m.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    active ? "border-indigo-500 bg-indigo-50/60" : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="truncate text-xs font-semibold text-slate-900">{m.name}</div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-lg font-bold tabular-nums text-emerald-700">{m.completed}</span>
                    <span className="text-[11px] text-slate-500">assembled</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-slate-500">
                    <span>{m.inProgress} active</span>
                    {m.onHold > 0 && <span className="font-semibold text-amber-700">{m.onHold} on hold</span>}
                    {m.serviceLogsCount > 0 && (
                      <span className="text-indigo-600">{m.serviceLogsCount} in Service App</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Every task ───────────────────────────────────────────────── */}
      <section className="space-y-2.5">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <ListChecks className="h-4 w-4 text-indigo-600" />
                Workshop Assembly Tasks
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 tabular-nums">
                  {filtered.length}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">Live overview across all mechanics and condition levels</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[160px] flex-1">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <Input
                placeholder="Search unit, model, mechanic..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 w-full pl-8 text-xs"
                aria-label="Search tasks"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Status"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus-ring"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="COMPLETED">Completed</option>
            </select>
            <select
              value={mechanicFilter}
              onChange={(e) => setMechanicFilter(e.target.value)}
              aria-label="Mechanic"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus-ring"
            >
              <option value="ALL">All Mechanics</option>
              {mechanics.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
            {loading ? "Loading…" : "No assembly tasks found matching the selected filters."}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs divide-y divide-slate-100">
            {/* Compact Header Row */}
            <div className="hidden sm:grid sm:grid-cols-[72px_1fr_104px_118px] gap-2.5 px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-[10px] font-semibold uppercase tracking-wider text-slate-500 items-center">
              <div>Unit</div>
              <div>Bicycle Model & Mechanic</div>
              <div className="text-center">Condition</div>
              <div className="text-right">Status</div>
            </div>

            {filtered.map((task) => (
              <div
                key={task.id}
                className={`px-3.5 py-2.5 transition-colors hover:bg-slate-50/80 grid grid-cols-1 sm:grid-cols-[72px_1fr_104px_118px] gap-2.5 items-center text-xs ${
                  task.unit.reservedFor ? "bg-amber-50/20" : ""
                }`}
              >
                {/* Col 1: Unit Code + Date */}
                <div className="flex items-center justify-between sm:block">
                  <div className="font-mono font-bold text-indigo-600 whitespace-nowrap text-xs">
                    {task.unit.unitCode}
                  </div>
                  <div className="text-[10px] text-slate-400 whitespace-nowrap tabular-nums">
                    {new Date(task.assignedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                  </div>
                  <StarChip reservedFor={task.unit.reservedFor} />
                  <Badge variant={statusVariant(task.status)} className="sm:hidden px-1.5 py-0 text-[10px]">
                    {task.status}
                  </Badge>
                </div>

                {/* Col 2: Bicycle Model + Brand + Assigned Mechanic */}
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate" title={task.unit.product.name}>
                    {task.unit.product.name}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {task.unit.product.brand.name} · <span className="font-medium text-slate-700">{task.assignedTo.name}</span>
                  </div>
                </div>

                {/* Col 3: Condition */}
                <div className="flex sm:justify-center">
                  <LevelChip level={task.level} />
                </div>

                {/* Col 4: Status & Hold Issue */}
                <div className="hidden sm:flex sm:flex-col sm:items-end gap-1">
                  <Badge variant={statusVariant(task.status)} className="px-1.5 py-0 text-[10px] whitespace-nowrap">
                    {task.status}
                  </Badge>
                  {task.status === "ON_HOLD" && (
                    <HoldIssueChip issue={task.holdIssue} legacyReason={task.holdReason} />
                  )}
                  {task.totalHoldSeconds > 0 && (
                    <span className="text-[10px] font-semibold text-amber-700">
                      {Math.round(task.totalHoldSeconds / 60)}m hold
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/** One held build: unit · product · issue · mechanic · on hold since · note (Q6). */
function HeldBuildRow({
  task,
  mayRaiseVendorIssue,
  onChanged,
}: {
  task: AssemblyTask;
  mayRaiseVendorIssue: boolean;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(task.holdNote ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function saveNote() {
    setSaving(true);
    setError("");
    const { error: failed, status } = await apiTry(`/api/assembly/tasks/${task.id}/hold-note`, {
      method: "PUT",
      json: { note },
    });
    setSaving(false);
    if (failed) {
      log.error("hold note save failed", { taskId: task.id, status });
      setError(failed);
      return;
    }
    setEditing(false);
    onChanged();
  }

  // "U-000481 · Hero Sprint 29 · Issue with the cycle" — the supervisor adds the rest (Q5).
  const vendorIssueHref = (() => {
    const params = new URLSearchParams({
      description: `${task.unit.unitCode} · ${task.unit.product.name} · ${HOLD_ISSUE_LABEL.CYCLE}${task.holdNote ? ` — ${task.holdNote}` : ""}`,
      issueType: "QUALITY",
      brandName: task.unit.product.brand.name,
    });
    if (task.unit.vendorId) params.set("vendorId", task.unit.vendorId);
    return `/vendor-issues/new?${params.toString()}`;
  })();

  return (
    <li className={`rounded-xl border bg-white p-3 text-xs shadow-xs ${task.holdIssue === "CYCLE" ? "border-red-200" : "border-amber-200"}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono font-bold text-indigo-600">{task.unit.unitCode}</span>
        <StarChip reservedFor={task.unit.reservedFor} />
        <HoldIssueChip issue={task.holdIssue} legacyReason={task.holdReason} />
      </div>
      <div className="mt-0.5 font-semibold text-slate-900">{task.unit.product.name}</div>
      <div className="mt-0.5 grid grid-cols-1 gap-x-3 text-[11px] text-slate-500 sm:grid-cols-2">
        <span>Mechanic: <strong className="text-slate-700">{task.assignedTo.name}</strong></span>
        <span>On hold since: {heldSince(task.holdStartedAt)}</span>
      </div>

      {editing ? (
        <div className="mt-2 space-y-2">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
            autoFocus
            aria-label={`Note for ${task.unit.unitCode}`}
            placeholder="What was agreed with the mechanic…"
            className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {error && <p className="text-[11px] text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              type="button"
              className="min-h-[44px]"
              onClick={() => {
                setEditing(false);
                setNote(task.holdNote ?? "");
                setError("");
              }}
            >
              Cancel
            </Button>
            <Button size="sm" type="button" disabled={saving} onClick={saveNote} className="min-h-[44px] gap-1 bg-indigo-600 text-white hover:bg-indigo-700">
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save note
            </Button>
          </div>
        </div>
      ) : (
        <>
          {task.holdNote && <p className="mt-1.5 rounded-lg bg-slate-50 p-2 text-slate-700">{task.holdNote}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" type="button" onClick={() => setEditing(true)} className="min-h-[44px] gap-1 text-xs">
              <Pencil className="h-3.5 w-3.5" />
              {task.holdNote ? "Edit note" : "Add note"}
            </Button>
            {task.holdIssue === "CYCLE" && mayRaiseVendorIssue && (
              <Link
                href={vendorIssueHref}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <TriangleAlert className="h-3.5 w-3.5" />
                Raise vendor issue
              </Link>
            )}
          </div>
        </>
      )}
    </li>
  );
}
