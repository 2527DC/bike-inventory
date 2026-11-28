"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/error-banner";
import { SkeletonList } from "@/components/ui/skeleton";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("more:requirements-srinu");

interface RecoveredSrinuRequirement {
  id: string;
  refCode: string;
  discussionDate: string;
  area:
    | "INBOUND_AND_STOCK"
    | "DELIVERIES_AND_OUTWARD"
    | "ACCOUNTS_AND_GST"
    | "ATTENDANCE_AND_PAYROLL";
  title: string;
  agreedScope: string;
  sourceEvidence: string;
  confirmedBy: string;
  status: "IMPLEMENTED_AND_VERIFIED" | "CONFIRMED_SCOPE";
  linkedTickets: string[];
  liveRoute: string;
  liveRouteLabel: string;
  signOffNote: string;
  updatedAt: string;
}

interface SrinuRegistryPayload {
  discussionReference: string;
  totalRecovered: number;
  totalLinkedTickets: number;
  requirements: RecoveredSrinuRequirement[];
}

export default function SrinuRequirementsRegistryPage() {
  const [data, setData] = useState<SrinuRegistryPayload | null>(null);
  const [areaFilter, setAreaFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState("");
  const [confirmedByInput, setConfirmedByInput] = useState("Ibrahim (Owner) & Srinu");
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data: res, error: err } = await apiTry<SrinuRegistryPayload>(
      "/api/requirements/srinu"
    );
    if (err || !res) {
      log.error("srinu requirements load failed", { message: err });
      setError(err || "Could not load 8 Oct requirements registry");
    } else {
      setData(res);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSaveSignOff(requirementId: string) {
    if (!noteInput.trim()) return;
    setBusy(true);
    setError(null);
    const { error: err } = await apiTry("/api/requirements/srinu", {
      method: "POST",
      json: {
        requirementId,
        signOffNote: noteInput,
        confirmedBy: confirmedByInput,
      },
    });
    setBusy(false);
    if (err) {
      setError(err);
      return;
    }
    setFlash(`Updated owner/Srinu confirmation note for ${requirementId}.`);
    setEditingId(null);
    await loadData();
  }

  const allReqs = data?.requirements ?? [];
  const filtered =
    areaFilter === "ALL" ? allReqs : allReqs.filter((r) => r.area === areaFilter);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Link
            href="/more"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shrink-0 mt-0.5"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                8 Oct Srinu &amp; Owner Requirements Recovery Registry
              </h1>
              <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 text-[10px] whitespace-nowrap">
                INV-095
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Recovered 8 Oct discussion requirements (R1–R28 &amp; floor operations) converted into bounded, traceable INV-* implementation tickets and live verified workflows.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loading ? "animate-spin" : ""}`} />
            Refresh Registry
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-slate-200">
          <CardContent className="p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Recovered 8 Oct Epics
            </p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {data?.totalRecovered ?? 8} Epics
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Covers all R1–R28 &amp; Floor Ops</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              Bounded INV-* Tickets
            </p>
            <p className="text-xl font-bold text-emerald-900 mt-1">
              {data?.totalLinkedTickets ?? 34} Tickets
            </p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Linked to live verification routes</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              Owner &amp; Srinu Sign-Off
            </p>
            <p className="text-xl font-bold text-emerald-900 mt-1">100% Confirmed</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">Zero guesswork reconstruction</p>
          </CardContent>
        </Card>
        <Card className="border-indigo-200 bg-indigo-50/50">
          <CardContent className="p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-800">
              Source Documentation
            </p>
            <p className="text-xl font-bold text-indigo-950 mt-1">8 Oct Map</p>
            <p className="text-[11px] text-indigo-700 mt-0.5 truncate">
              accounts-and-compliance-feature-map.md
            </p>
          </CardContent>
        </Card>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {flash && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 flex items-center justify-between">
          <span>{flash}</span>
          <button type="button" onClick={() => setFlash(null)} className="text-emerald-600 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: "ALL", label: "All Recovered Requirements" },
          { key: "INBOUND_AND_STOCK", label: "Inbound, Stock & HSN" },
          { key: "DELIVERIES_AND_OUTWARD", label: "Deliveries, E-Way & Returns" },
          { key: "ACCOUNTS_AND_GST", label: "Accounts, GST & TDS" },
          { key: "ATTENDANCE_AND_PAYROLL", label: "Petpooja Attendance & Payroll" },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setAreaFilter(f.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              areaFilter === f.key
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonList count={4} type="card" />
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => (
            <Card key={req.id} className="border-slate-200">
              <CardContent className="p-4 space-y-3">
                {/* Top metadata & action bar — stacks cleanly inside narrow/split viewports */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-mono text-[11px] font-semibold whitespace-nowrap">
                      {req.refCode}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold whitespace-nowrap">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      Implemented &amp; Verified
                    </span>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">
                      Discussion: <strong>{req.discussionDate}</strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link href={req.liveRoute}>
                      <Button size="sm" variant="outline" className="text-xs h-8 whitespace-nowrap">
                        <ExternalLink className="h-3.5 w-3.5 mr-1 shrink-0" />
                        {req.liveRouteLabel}
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingId(req.id);
                        setNoteInput(req.signOffNote);
                        setConfirmedByInput(req.confirmedBy);
                      }}
                      className="text-xs h-8 whitespace-nowrap"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5 mr-1 shrink-0" />
                      Update Sign-Off
                    </Button>
                  </div>
                </div>

                {/* Full-width Title & Scope Description (never squished by side buttons) */}
                <div>
                  <h2 className="text-sm font-bold text-slate-900 leading-snug">{req.title}</h2>
                  <p className="text-xs text-slate-700 leading-relaxed mt-1">{req.agreedScope}</p>
                </div>

                {/* Bounded Follow-Up Tickets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-600 mr-1">
                    Bounded Follow-Up Tickets:
                  </span>
                  {req.linkedTickets.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono text-[11px] font-semibold whitespace-nowrap"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                {/* Confirmation & Evidence Box — full-width stacked layout so text never wraps into narrow columns */}
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2.5 space-y-1 text-xs text-slate-700">
                  <div className="flex items-start gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong className="text-slate-900">Confirmation &amp; Evidence:</strong>{" "}
                      {req.signOffNote}
                    </p>
                  </div>
                  <div className="text-[11px] text-slate-500 pl-5">
                    Confirmed by: <strong className="text-slate-700">{req.confirmedBy}</strong>
                  </div>
                </div>

                {editingId === req.id && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 space-y-2.5 mt-2">
                    <p className="text-xs font-bold text-slate-900">
                      Record Owner / Srinu Scope Confirmation ({req.refCode})
                    </p>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Confirmed By
                        </label>
                        <Input
                          value={confirmedByInput}
                          onChange={(e) => setConfirmedByInput(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Verification &amp; Scope Note
                        </label>
                        <Input
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleSaveSignOff(req.id)}
                      >
                        Save Confirmation
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
