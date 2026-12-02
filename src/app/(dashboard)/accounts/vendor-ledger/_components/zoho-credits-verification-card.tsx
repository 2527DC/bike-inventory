"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FileDown, CheckCircle2, AlertTriangle, Plus, Link2, RefreshCw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiTry } from "@/lib/api-client";
import type {
  ImportedCreditDebitNote,
  ExpectedBrandCreditItem,
} from "@/app/api/zoho/credit-notes/route";

interface CreditsResponse {
  summary: {
    creditNotesCount: number;
    debitNotesCount: number;
    expectedCreditsCount: number;
    pendingVerificationAmount: number;
  };
  notes: ImportedCreditDebitNote[];
  expectedCredits: ExpectedBrandCreditItem[];
}

function fmtINR(v: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(v);
}

export function ZohoCreditsVerificationCard({
  vendorId,
  vendorName,
  onLedgerChanged,
}: {
  vendorId: string;
  vendorName: string;
  onLedgerChanged: () => void;
}) {
  const [data, setData] = useState<CreditsResponse | null>(null);
  const [tab, setTab] = useState<"zoho_notes" | "verify_credits">("zoho_notes");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Zoho CN / DN Import form state (INV-064)
  const [zohoSourceId, setZohoSourceId] = useState("ZCN-9841201");
  const [noteNo, setNoteNo] = useState("CN-EM-2026-104");
  const [noteType, setNoteType] = useState<"CREDIT_NOTE" | "DEBIT_NOTE">("CREDIT_NOTE");
  const [noteAmt, setNoteAmt] = useState("12500");
  const [noteReason, setNoteReason] = useState(
    "EMotorad Q3 Scheme & Battery Warranty Credit Note"
  );
  const [customerAssoc, setCustomerAssoc] = useState("");

  // Expected Brand Credit form state (INV-067)
  const [expTitle, setExpTitle] = useState(
    "EMotorad (EM) Q3 Scheme & Warranty Battery Reimbursement"
  );
  const [expAmt, setExpAmt] = useState("15000");
  const [expPromisedBy, setExpPromisedBy] = useState("EM Regional ASM (WhatsApp + Email)");
  const [expEvidence, setExpEvidence] = useState(
    "Approved claim sheet ref EM-BLR-OCT26 for 10 T-Rex Air units + 1 warranty controller"
  );
  const [selectedNoteByGap, setSelectedNoteByGap] = useState<Record<string, string>>({});

  const loadData = useCallback(() => {
    apiTry<CreditsResponse>(`/api/zoho/credit-notes?vendorId=${vendorId}`).then(
      ({ data: res }) => {
        if (res) setData(res);
      }
    );
  }, [vendorId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleImportSingle = async () => {
    setBusy(true);
    setErr(null);
    setBanner(null);
    try {
      const { data: res, error } = await apiTry<{
        importedCount: number;
        skippedDuplicates: number;
      }>("/api/zoho/credit-notes", {
        method: "POST",
        json: {
          action: "import_zoho_notes",
          items: [
            {
              zohoSourceId,
              noteNumber: noteNo,
              noteType,
              vendorId,
              customerName: customerAssoc || undefined,
              amount: Number(noteAmt) || 0,
              noteDate: new Date().toISOString().slice(0, 10),
              reason: noteReason,
            },
          ],
        },
      });
      if (error) setErr(error);
      else if (res) {
        setBanner(
          res.importedCount > 0
            ? `Imported ${res.importedCount} Zoho ${noteType.replace("_", " ")} (${noteNo} · Source ID: ${zohoSourceId}).`
            : `Skipped duplicate (${noteNo} / ${zohoSourceId} already exists — 0 duplicates created).`
        );
        loadData();
        onLedgerChanged();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleImportEligiblePair = async () => {
    setBusy(true);
    setErr(null);
    setBanner(null);
    try {
      const { data: res, error } = await apiTry<{
        importedCount: number;
        skippedDuplicates: number;
      }>("/api/zoho/credit-notes", {
        method: "POST",
        json: {
          action: "import_zoho_notes",
          items: [
            {
              zohoSourceId: "ZCN-9841201",
              noteNumber: "CN-ZOHO-2026-104",
              noteType: "CREDIT_NOTE",
              vendorId,
              amount: 12500,
              noteDate: new Date().toISOString().slice(0, 10),
              reason: `Zoho Vendor Credit Note — ${vendorName} Scheme & Warranty Claim`,
            },
            {
              zohoSourceId: "ZDN-9841202",
              noteNumber: "DN-ZOHO-2026-041",
              noteType: "DEBIT_NOTE",
              vendorId,
              customerName: "BCH Hub Transit Claim",
              amount: 3200,
              noteDate: new Date().toISOString().slice(0, 10),
              reason: `Zoho Debit Note — Short-shipped accessory adjustment`,
            },
          ],
        },
      });
      if (error) setErr(error);
      else if (res) {
        setBanner(
          `Zoho Pull Complete: Imported ${res.importedCount} note(s), Skipped ${res.skippedDuplicates} duplicate(s).`
        );
        loadData();
        onLedgerChanged();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateExpectedCredit = async () => {
    setBusy(true);
    setErr(null);
    setBanner(null);
    try {
      const { error } = await apiTry("/api/zoho/credit-notes", {
        method: "POST",
        json: {
          action: "create_expected_brand_credit",
          vendorId,
          title: expTitle,
          expectedAmount: Number(expAmt) || 0,
          gapType: "CREDIT_NOTE_PENDING",
          promisedBy: expPromisedBy,
          evidenceText: expEvidence,
        },
      });
      if (error) setErr(error);
      else {
        setBanner("Expected brand credit recorded with evidence.");
        loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyCredit = async (gapId: string) => {
    const creditNotes = (data?.notes ?? []).filter((n) => n.noteType === "CREDIT_NOTE");
    const chosenNoteId = selectedNoteByGap[gapId] || creditNotes[0]?.id;
    if (!chosenNoteId) {
      setErr("Import or select a Credit Note receipt first to verify against.");
      return;
    }

    setBusy(true);
    setErr(null);
    setBanner(null);
    try {
      const { data: res, error } = await apiTry<{ summaryText: string }>(
        "/api/zoho/credit-notes",
        {
          method: "POST",
          json: {
            action: "verify_brand_credit",
            gapId,
            noteEntryId: chosenNoteId,
          },
        }
      );
      if (error) setErr(error);
      else if (res) {
        setBanner(res.summaryText);
        loadData();
        onLedgerChanged();
      }
    } finally {
      setBusy(false);
    }
  };

  const notes = data?.notes ?? [];
  const creditNotesOnly = notes.filter((n) => n.noteType === "CREDIT_NOTE");
  const expectedCredits = data?.expectedCredits ?? [];

  return (
    <Card className="mb-3 border-slate-200">
      <CardContent className="p-3 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <p className="text-xs font-bold text-slate-900">
              Zoho Credit/Debit Notes & Brand Credit Verification ({vendorName})
            </p>
            <p className="text-[11px] text-slate-500">
              Pull Zoho Credit/Debit Notes with source IDs (INV-064) & verify expected EM/brand credits against receipts (INV-067)
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleImportEligiblePair}
            className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 flex items-center gap-1.5 shrink-0"
          >
            <FileDown className="h-3.5 w-3.5" />
            Pull Zoho CN + DN Pair
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("zoho_notes")}
            className={`py-1.5 px-2 rounded-md transition-colors ${
              tab === "zoho_notes"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Zoho Credit & Debit Notes ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("verify_credits")}
            className={`py-1.5 px-2 rounded-md transition-colors ${
              tab === "verify_credits"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Verify Expected Brand Credits ({expectedCredits.length})
          </button>
        </div>

        {err && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700">
            {err}
          </div>
        )}
        {banner && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-800">
            {banner}
          </div>
        )}

        {tab === "zoho_notes" ? (
          <div className="space-y-3">
            {/* Import Form */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
              <p className="text-xs font-semibold text-slate-800">
                Import Zoho Credit / Debit Note (Deduplicated by Source ID)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500">Note Type</label>
                  <select
                    value={noteType}
                    onChange={(e) =>
                      setNoteType(e.target.value as "CREDIT_NOTE" | "DEBIT_NOTE")
                    }
                    className="w-full py-1.5 px-2 rounded-md border border-slate-300 bg-white text-xs font-medium"
                  >
                    <option value="CREDIT_NOTE">CREDIT_NOTE</option>
                    <option value="DEBIT_NOTE">DEBIT_NOTE</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Zoho Source ID</label>
                  <Input
                    value={zohoSourceId}
                    onChange={(e) => setZohoSourceId(e.target.value)}
                    placeholder="ZCN-9841201"
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Note Number</label>
                  <Input
                    value={noteNo}
                    onChange={(e) => setNoteNo(e.target.value)}
                    placeholder="CN-EM-2026-104"
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Amount (₹)</label>
                  <Input
                    type="number"
                    value={noteAmt}
                    onChange={(e) => setNoteAmt(e.target.value)}
                    className="text-xs tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="text-[11px] text-slate-500">Reason / Description</label>
                  <Input
                    value={noteReason}
                    onChange={(e) => setNoteReason(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">
                    Customer / Ref Link (Optional)
                  </label>
                  <Input
                    value={customerAssoc}
                    onChange={(e) => setCustomerAssoc(e.target.value)}
                    placeholder="Optional customer ref"
                    className="text-xs"
                  />
                </div>
              </div>
              <Button
                size="sm"
                onClick={handleImportSingle}
                disabled={busy}
                className="w-full bg-[#185ad8] hover:bg-[#1047b3] text-white text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Import Zoho Note
              </Button>
            </div>

            {/* Imported Notes List */}
            <div className="space-y-1.5">
              {notes.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-3">
                  No Zoho credit or debit notes imported for this vendor yet.
                </p>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-slate-200 bg-white p-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge
                          variant={n.noteType === "CREDIT_NOTE" ? "success" : "warning"}
                          className="text-[10px]"
                        >
                          {n.noteType === "CREDIT_NOTE" ? "CREDIT NOTE" : "DEBIT NOTE"}
                        </Badge>
                        <span className="font-mono font-bold text-slate-900">
                          {n.noteNumber}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono text-slate-600">
                          Source ID: {n.zohoSourceId}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                        Vendor: <strong>{n.vendorName}</strong>
                        {n.customerName ? ` · Customer/Ref: ${n.customerName}` : ""} ·{" "}
                        {n.reason || "Zoho imported note"}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p
                        className={`text-sm font-bold ${
                          n.noteType === "CREDIT_NOTE"
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        {fmtINR(n.amount)}
                      </p>
                      <p className="text-[10px] text-slate-400">{n.noteDate}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Record Expected Brand Credit Form (INV-067) */}
            <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-2.5 space-y-2">
              <p className="text-xs font-semibold text-blue-950">
                Record Expected EM / Brand Credit Claim (INV-067)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="sm:col-span-2">
                  <label className="text-[11px] text-slate-600">Claim Title</label>
                  <Input
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    className="text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600">Expected Credit (₹)</label>
                  <Input
                    type="number"
                    value={expAmt}
                    onChange={(e) => setExpAmt(e.target.value)}
                    className="text-xs tabular-nums bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-600">Promised By</label>
                  <Input
                    value={expPromisedBy}
                    onChange={(e) => setExpPromisedBy(e.target.value)}
                    className="text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600">
                    Evidence Citation (WhatsApp / Email / Claim Sheet)
                  </label>
                  <Input
                    value={expEvidence}
                    onChange={(e) => setExpEvidence(e.target.value)}
                    className="text-xs bg-white"
                  />
                </div>
              </div>
              <Button
                size="sm"
                onClick={handleCreateExpectedCredit}
                disabled={busy}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs"
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Record Expected Brand Credit
              </Button>
            </div>

            {/* Expected Credits List & Receipt Matcher */}
            <div className="space-y-2">
              {expectedCredits.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-3">
                  No expected brand credits recorded for this vendor yet.
                </p>
              ) : (
                expectedCredits.map((ec) => (
                  <div
                    key={ec.id}
                    className={`rounded-lg border p-2.5 text-xs space-y-2 ${
                      ec.verificationState === "VERIFIED_FULL"
                        ? "border-emerald-200 bg-emerald-50/40"
                        : ec.verificationState === "PARTIAL_DIFFERENCE"
                        ? "border-amber-200 bg-amber-50/50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-slate-700">
                            #{ec.number}
                          </span>
                          <span className="font-bold text-slate-900">{ec.title}</span>
                          <Badge
                            variant={
                              ec.verificationState === "VERIFIED_FULL"
                                ? "success"
                                : ec.verificationState === "PARTIAL_DIFFERENCE"
                                ? "warning"
                                : "default"
                            }
                            className="text-[10px]"
                          >
                            {ec.verificationState === "VERIFIED_FULL"
                              ? "VERIFIED IN FULL"
                              : ec.verificationState === "PARTIAL_DIFFERENCE"
                              ? `PENDING DIFFERENCE: ${fmtINR(ec.differenceAmount)}`
                              : "PENDING CREDIT RECEIPT"}
                          </Badge>
                        </div>
                        {ec.evidenceText && (
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Evidence: {ec.evidenceText}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-xs text-slate-500">
                          Expected: <strong className="text-slate-900">{fmtINR(ec.expectedAmount)}</strong>
                        </p>
                        <p className="text-xs text-emerald-700">
                          Received: <strong>{fmtINR(ec.receivedAmount)}</strong>
                        </p>
                        {ec.differenceAmount > 0 && (
                          <p className="text-xs font-bold text-red-600">
                            Shortfall: {fmtINR(ec.differenceAmount)}
                          </p>
                        )}
                      </div>
                    </div>

                    {ec.result && (
                      <p className="rounded bg-white/80 border border-slate-200 px-2 py-1 text-[11px] text-slate-700">
                        ✓ {ec.result}
                      </p>
                    )}

                    {creditNotesOnly.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        <select
                          value={selectedNoteByGap[ec.id] ?? creditNotesOnly[0]?.id ?? ""}
                          onChange={(e) =>
                            setSelectedNoteByGap((prev) => ({
                              ...prev,
                              [ec.id]: e.target.value,
                            }))
                          }
                          className="flex-1 py-1.5 px-2 rounded border border-slate-300 bg-white text-xs font-mono"
                        >
                          {creditNotesOnly.map((cn) => (
                            <option key={cn.id} value={cn.id}>
                              Match Receipt: {cn.noteNumber} ({fmtINR(cn.amount)}) — {cn.zohoSourceId}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleVerifyCredit(ec.id)}
                          className="px-3 py-1.5 rounded bg-[#185ad8] text-white text-xs font-semibold hover:bg-[#1047b3] transition-colors flex items-center gap-1 shrink-0"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          Verify Against Receipt
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
