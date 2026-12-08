"use client";

import { useEffect, useId, useRef } from "react";
import { AlertTriangle, ArrowRight, RotateCcw } from "lucide-react";
import type { MisplacedItemRow } from "./types";

interface WrongBinDialogProps {
  alert: {
    misplacedItem: MisplacedItemRow;
    activeBin: { id: string; code: string; ruleSummary: string };
    homeBin: {
      id: string;
      code: string;
      name: string;
      floor: string | null;
      zone: string | null;
    } | null;
    homeBinRuleSummary: string | null;
    mismatchReason: string;
  } | null;
  undoing: boolean;
  onContinue: () => void;
  onUndo: (misplacedItemId: string) => void;
}

/**
 * Step 3 — Zero-Friction Wrong-Bin / Rule-Mismatch Alert Sheet (plan 0212, R4, R5):
 * Uses native `<dialog>` (`showModal()`) so focus lands directly on `Got It — Continue Scanning →`
 * and `Esc` / Android back gesture resumes scanning immediately without making bin-change decisions now.
 */
export function WrongBinDialog({
  alert,
  undoing,
  onContinue,
  onUndo,
}: WrongBinDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (alert && !dlg.open) {
      dlg.showModal();
    } else if (!alert && dlg.open) {
      dlg.close();
    }
  }, [alert]);

  if (!alert) return null;

  const { misplacedItem, activeBin, homeBin, homeBinRuleSummary } = alert;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onContinue}
      className="mt-auto mb-0 mx-auto w-full max-w-md rounded-t-3xl sm:my-auto sm:rounded-2xl border border-red-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/60 [overscroll-behavior:contain]"
    >
      <div className="bg-gradient-to-r from-red-600 to-amber-600 px-4 py-3 text-white flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <h1 id={titleId} className="text-xs font-extrabold uppercase tracking-wider">
          Bin Rule Mismatch · Wrong Bin
        </h1>
      </div>

      <div className="p-4 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] space-y-3.5">
        <div>
          <p className="text-base font-extrabold text-slate-900 leading-snug text-balance">
            {misplacedItem.product.name}
          </p>
          <p className="text-xs font-mono font-semibold text-slate-600 mt-0.5">
            Code: {misplacedItem.scannedCode}
            {misplacedItem.quantity > 1 ? ` · Qty ${misplacedItem.quantity}` : ""}
          </p>
        </div>

        {/* Side-by-side route & rule comparison matching V3 mockup */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Scanned In
            </p>
            <p className="font-mono text-sm font-extrabold text-slate-900 mt-0.5">
              {activeBin.code}
            </p>
            <p className="text-[10px] text-slate-600 mt-1 leading-snug">
              Rule: {activeBin.ruleSummary}
            </p>
          </div>

          <div className="flex items-center justify-center text-amber-600">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Home Bin
            </p>
            <p className="font-mono text-sm font-extrabold text-amber-950 mt-0.5">
              {homeBin ? homeBin.code : "Unassigned"}
            </p>
            <p className="text-[10px] text-amber-900 mt-1 leading-snug">
              {homeBin
                ? [
                    homeBin.floor ? `Fl ${homeBin.floor}` : null,
                    homeBin.zone,
                    homeBinRuleSummary ? `Rule: ${homeBinRuleSummary}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || homeBin.name
                : "No Home Bin Rule configured"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-950 font-medium text-pretty">
          Saved to <strong>Post-Audit Move List</strong>. Do not move now — keep scanning this bin.
        </div>

        <button
          type="button"
          autoFocus
          onClick={onContinue}
          className="w-full min-h-[48px] rounded-xl bg-[#185ad8] hover:bg-[#1047b3] text-white text-sm font-bold shadow-sm cursor-pointer focus-ring"
        >
          Got It — Continue Scanning →
        </button>

        <div className="text-center">
          <button
            type="button"
            disabled={undoing}
            onClick={() => onUndo(misplacedItem.id)}
            className="min-h-[36px] px-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 underline disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{undoing ? "Undoing…" : "Undo scan"}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
