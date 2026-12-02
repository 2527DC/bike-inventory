"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Upload, FileSpreadsheet, Loader2, CheckCircle2,
  AlertTriangle, Eye, ChevronDown, ChevronUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("accounts:bank-upload");
const BANK_ACCOUNTS = ["ICICI", "HDFC Hub", "Centre HDFC", "Dhanlaxmi"] as const;

interface StatementItem {
  id: string;
  bank: string;
  fileName: string;
  fromDate: string | null;
  toDate: string | null;
  totalCredits: number;
  totalDebits: number;
  txnCount: number;
  matchedCount: number;
  flaggedCount: number;
  createdAt: string;
  uploadedBy: { name: string };
}

interface Diagnostics {
  step?: string;
  fileStats?: { name: string; size: string; lines: number; chars: number };
  filePreview?: string;
  aiResponse?: string;
  hint?: string;
}

type UploadStep = "idle" | "reading" | "parsing" | "matching" | "done" | "error";

const STEPS: { key: UploadStep; label: string }[] = [
  { key: "reading", label: "Reading file" },
  { key: "parsing", label: "AI parsing transactions" },
  { key: "matching", label: "Matching vendors & bills" },
  { key: "done", label: "Complete" },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

export default function BankUploadPage() {
  const [statements, setStatements] = useState<StatementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [bank, setBank] = useState<string>("ICICI");
  const [bankFilter, setBankFilter] = useState<string>("ALL");
  const [periodFilter, setPeriodFilter] = useState<"ALL" | "7D" | "30D">("ALL");
  const [error, setError] = useState("");
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);
  const [showDiag, setShowDiag] = useState(false);
  const [success, setSuccess] = useState("");
  const [step, setStep] = useState<UploadStep>("idle");

  const fetchStatements = useCallback(async () => {
    setLoading(true);
    const { data, error: fetchError } = await apiTry<StatementItem[]>("/api/bank-statements");
    if (!fetchError && data) {
      setStatements(data);
    } else if (fetchError) {
      log.warn("Failed to load bank statements", { error: fetchError });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchStatements();
  }, [fetchStatements]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError("");
    setSuccess("");
    setDiagnostics(null);
    setShowDiag(false);
    setStep("reading");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("bank", bank);

    try {
      // Simulate reading step briefly then move to parsing
      await new Promise((r) => setTimeout(r, 400));
      setStep("parsing");

      const res = await apiTry<{ txnCount: number; matchedCount: number; flaggedCount: number }>(
        "/api/bank-statements",
        { method: "POST", body: formData }
      );

      if (res.error || !res.data) {
        setStep("error");
        setError(res.error || "Upload failed");
        const errDiag = (res.errorData as { diagnostics?: Diagnostics } | undefined)?.diagnostics;
        if (errDiag) {
          setDiagnostics(errDiag);
        }
        log.warn("Bank statement upload failed", { bank, status: res.status, error: res.error });
      } else {
        setStep("matching");
        await new Promise((r) => setTimeout(r, 300));
        setStep("done");
        setSuccess(
          `Processed ${res.data.txnCount} transactions. ${res.data.matchedCount} matched, ${res.data.flaggedCount} flagged.`
        );
        void fetchStatements();
      }
    } catch {
      setStep("error");
      setError("Upload failed — check your connection");
    } finally {
      setUploading(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.key === step);
  const progressPct = step === "error" ? stepIndex >= 0 ? (stepIndex / STEPS.length) * 100 : 25
    : step === "done" ? 100
    : step === "idle" ? 0
    : ((stepIndex + 0.5) / STEPS.length) * 100;

  return (
    <div className="space-y-4">
      <WorkbenchHeader
        backHref="/accounts"
        backLabel="Accounts Hub"
        eyebrow="Reconciliation"
        title="Bank Statement Upload"
        subtitle="Upload CSV or XLS statements from ICICI, HDFC Hub, Centre HDFC, or Dhanlaxmi for AI matching."
      />

      {/* Upload Card */}
      <Card className="border-slate-300 bg-white">
        <CardContent className="p-4 sm:p-5">
          <div className="text-center mb-4">
            <div className="h-10 w-10 rounded-lg bg-slate-100 text-slate-700 inline-flex items-center justify-center mx-auto mb-2">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-slate-900">Select Bank Account &amp; Upload Statement</p>
            <p className="text-xs text-slate-500 mt-0.5">Supports `.csv`, `.xls`, `.xlsx`, and `.txt` bank exports</p>
          </div>

          {/* Bank Selector */}
          <div className="flex flex-wrap gap-2 justify-center mb-4" role="group" aria-label="Select bank account">
            {BANK_ACCOUNTS.map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={bank === b}
                onClick={() => setBank(b)}
                className={`min-h-[44px] px-4 rounded-lg text-xs font-semibold border transition-colors focus-ring ${
                  bank === b
                    ? "bg-[#185ad8] text-white border-[#185ad8]"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                {b}
              </button>
            ))}
          </div>

          {/* File Input */}
          <label className={`flex min-h-[44px] items-center justify-center gap-2 w-full py-3 rounded-lg text-sm font-semibold cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 ${
            uploading ? "bg-slate-100 text-slate-400" : "bg-[#185ad8] text-white hover:bg-[#1047b3]"
          }`}>
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Choose File &amp; Upload ({bank})
              </>
            )}
            <input
              type="file"
              accept=".csv,.xls,.xlsx,.txt"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
                e.target.value = "";
              }}
            />
          </label>

          {/* Progress Bar */}
          {step !== "idle" && (
            <div className="mt-3">
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    step === "error" ? "bg-red-500" : step === "done" ? "bg-green-500" : "bg-blue-500"
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex justify-between mt-1.5">
                {STEPS.map((s, i) => {
                  const isActive = s.key === step;
                  const isPast = stepIndex > i || step === "done";
                  const isFailed = step === "error" && stepIndex === i;
                  return (
                    <div key={s.key} className="flex items-center gap-1">
                      {isPast ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                      ) : isFailed ? (
                        <AlertTriangle className="h-3 w-3 text-red-500" />
                      ) : isActive ? (
                        <Loader2 className="h-3 w-3 text-blue-500 animate-spin" />
                      ) : (
                        <div className="h-3 w-3 rounded-full border border-slate-300" />
                      )}
                      <span className={`text-[10px] ${isPast ? "text-green-600" : isFailed ? "text-red-600" : isActive ? "text-blue-600 font-medium" : "text-slate-400"}`}>
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error with diagnostics */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
          <div className="flex items-start gap-2 text-xs text-red-700">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium">{error}</p>
              {diagnostics && (
                <button
                  onClick={() => setShowDiag(!showDiag)}
                  className="flex items-center gap-1 mt-1 text-red-500 hover:text-red-700"
                >
                  {showDiag ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  {showDiag ? "Hide" : "Show"} debug info
                </button>
              )}
              {diagnostics && showDiag && (
                <div className="mt-2 bg-red-100/50 rounded p-2 space-y-1.5 text-[10px] font-mono">
                  {diagnostics.step && (
                    <p><span className="font-semibold">Failed at:</span> {diagnostics.step}</p>
                  )}
                  {diagnostics.hint && (
                    <p><span className="font-semibold">Hint:</span> {diagnostics.hint}</p>
                  )}
                  {diagnostics.fileStats && (
                    <p><span className="font-semibold">File:</span> {diagnostics.fileStats.name} ({diagnostics.fileStats.size}, {diagnostics.fileStats.lines} lines, {diagnostics.fileStats.chars} chars)</p>
                  )}
                  {diagnostics.filePreview && (
                    <div>
                      <p className="font-semibold mb-0.5">File preview (first 10 lines):</p>
                      <pre className="whitespace-pre-wrap text-[9px] bg-white/50 rounded p-1.5 max-h-32 overflow-y-auto border border-red-200">
                        {diagnostics.filePreview}
                      </pre>
                    </div>
                  )}
                  {diagnostics.aiResponse && (
                    <div>
                      <p className="font-semibold mb-0.5">AI response:</p>
                      <pre className="whitespace-pre-wrap text-[9px] bg-white/50 rounded p-1.5 max-h-32 overflow-y-auto border border-red-200">
                        {diagnostics.aiResponse}
                      </pre>
                    </div>
                  )}
                </div>
              )}
              <button onClick={() => { setError(""); setDiagnostics(null); setStep("idle"); }} className="underline mt-1">dismiss</button>
            </div>
          </div>
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-2.5 mb-3 text-xs text-green-700 flex items-start gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <div>{success} <button onClick={() => { setSuccess(""); setStep("idle"); }} className="underline ml-1">dismiss</button></div>
        </div>
      )}

      {/* Past Statements */}
      <search aria-label="Filter uploaded bank statements" className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">Past Uploads</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Filter by bank"
            value={bankFilter}
            onChange={(e) => setBankFilter(e.target.value)}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-slate-900"
          >
            <option value="ALL">All 4 Banks</option>
            {BANK_ACCOUNTS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
          {(["ALL", "7D", "30D"] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={periodFilter === p}
              onClick={() => setPeriodFilter(p)}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
                periodFilter === p
                  ? "bg-[#185ad8] text-white border-[#185ad8]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {p === "ALL" ? "All Weeks" : p === "7D" ? "This Week" : "Last 30 Days"}
            </button>
          ))}
        </div>
      </search>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="h-5 w-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : statements.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <FileSpreadsheet className="h-7 w-7 text-slate-300 mx-auto mb-1.5" />
            <p className="text-xs font-medium text-slate-500">No bank statements uploaded yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {statements
            .filter((s) => bankFilter === "ALL" || s.bank === bankFilter)
            .filter((s) => {
              if (periodFilter === "ALL") return true;
              const days = periodFilter === "7D" ? 7 : 30;
              return Date.now() - new Date(s.createdAt).getTime() <= days * 86400000;
            })
            .map((s) => {
              const pendingCount = s.txnCount - s.matchedCount - s.flaggedCount;
              return (
                <Link key={s.id} href={`/accounts/reconcile/${s.id}`} className="block focus-ring rounded-lg">
                  <Card className="hover:border-slate-300 transition-colors">
                    <CardContent className="p-3.5">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="default" className="text-[10px] uppercase">{s.bank}</Badge>
                            <span className="text-sm font-semibold text-slate-900 truncate">{s.fileName}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {s.fromDate && s.toDate
                              ? `${new Date(s.fromDate).toLocaleDateString("en-IN")} – ${new Date(s.toDate).toLocaleDateString("en-IN")}`
                              : new Date(s.createdAt).toLocaleDateString("en-IN")}
                            {" · "}by {s.uploadedBy.name}
                          </p>
                        </div>
                        <Eye className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs tabular-nums">
                        <div className="flex items-center gap-3">
                          <span className="text-slate-600 font-medium">{s.txnCount} txns</span>
                          <span className="text-green-700 font-medium">{s.matchedCount} matched</span>
                          {s.flaggedCount > 0 && (
                            <span className="text-red-700 font-semibold">{s.flaggedCount} flagged</span>
                          )}
                          <span className="text-slate-500">{pendingCount} pending</span>
                        </div>
                        <div className="flex items-center gap-3 font-semibold">
                          <span className="text-green-700">In: {formatCurrency(s.totalCredits)}</span>
                          <span className="text-red-700">Out: {formatCurrency(s.totalDebits)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
        </div>
      )}
    </div>
  );
}
