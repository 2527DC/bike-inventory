"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ErrorBanner } from "@/components/ui/error-banner";
import { WorkbenchHeader } from "@/components/ui/workbench";
import { usePermissions } from "@/lib/use-permissions";
import { apiTry } from "@/lib/api-client";
import { createLogger } from "@/lib/logger";

const log = createLogger("settings:approvals");

/**
 * Settings → Approvals (plan 1709-priority-build-and-stock-flow, R26, Q18; R35–R37, Q30).
 *
 * Three things, one screen: what counts as an approver's mistake, who is making them, and when
 * the dashboard starts calling something stuck. The two rules are editable with `settings.edit`;
 * the table needs `reports.view` and is simply absent without it — the server refuses either way,
 * these checks only decide what is drawn.
 *
 * The rate is NOT a score to manage people by and the copy says so. It is here to find a
 * pattern — one approver whose shipments are corrected every week is usually a training or a
 * paperwork problem, not a dishonest person.
 *
 * The stuck hours are saved SEPARATELY, to `/api/settings/stuck-hours`, not folded into the
 * approval rule: both PUTs take a whole object, so one Save carrying both would let a stale half
 * of this form quietly revert the other.
 */

interface ApprovalRules {
  countCorrection: boolean;
  countShortReceive: boolean;
  countReversal: boolean;
  countFlag: boolean;
  windowDays: number;
}

interface ApproverRow {
  approverId: string;
  approverName: string;
  approvals: number;
  errors: { corrections: number; shortReceives: number; reversals: number; flags: number };
  totalErrors: number;
  rate: number | null;
}

interface ErrorRateResponse {
  days: number;
  rules: ApprovalRules;
  approvers: ApproverRow[];
  unmatchedCorrections: number;
}

const TOGGLES: Array<{ key: keyof ApprovalRules; label: string; help: string }> = [
  {
    key: "countCorrection",
    label: "A correction soon after an approval",
    help: "A stock audit changed the quantity of something this approver had let in, within the window below",
  },
  {
    key: "countShortReceive",
    label: "A short receipt",
    help: "A transfer they approved arrived with less than was dispatched",
  },
  {
    key: "countReversal",
    label: "A reversal",
    help: "An approval of theirs was undone — a cancelled approved transfer, a deleted approved shipment",
  },
  {
    key: "countFlag",
    label: "A customer flag",
    help: "Recorded either way. Off by default: a complaint is usually about the goods, not the approval",
  },
];

const WINDOWS = [1, 3, 7, 14, 30];

/** The dashboard's "Stuck" row (R35–R37, Q30). A short outward has no threshold: it is stuck at once. */
interface StuckHours {
  approvals: number;
  inbound: number;
  holds: number;
}

const STUCK_FIELDS: Array<{ key: keyof StuckHours; label: string; help: string }> = [
  {
    key: "approvals",
    label: "Approvals waiting",
    help: "A request nobody has approved or sent back after this many hours",
  },
  {
    key: "inbound",
    label: "Inbound not received",
    help: "A shipment raised this many hours ago that has still not reached the shelf",
  },
  {
    key: "holds",
    label: "Builds on hold",
    help: "A build paused this many hours ago, whether the issue is the cycle or the workfloor",
  },
];

export default function ApprovalSettingsPage() {
  const { can, loading: permsLoading } = usePermissions();
  const canEdit = can("settings", "edit");
  const canSeeReport = can("reports", "view");

  const [rules, setRules] = useState<ApprovalRules | null>(null);
  const [stuck, setStuck] = useState<StuckHours | null>(null);
  const [report, setReport] = useState<ErrorRateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingStuck, setSavingStuck] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    const { data, error: err } = await apiTry<ErrorRateResponse>("/api/approvals/error-rate");
    if (err) {
      log.warn("error rate failed", { message: err });
      return;
    }
    setReport(data);
  }, []);

  useEffect(() => {
    if (permsLoading) return;
    let cancelled = false;
    (async () => {
      const [rulesRes, stuckRes] = await Promise.all([
        apiTry<ApprovalRules>("/api/approvals/rules"),
        apiTry<StuckHours>("/api/settings/stuck-hours"),
      ]);
      if (!cancelled) {
        if (rulesRes.error) {
          log.warn("approval rules failed", { message: rulesRes.error });
          setError(rulesRes.error);
        } else {
          setRules(rulesRes.data);
        }
        if (stuckRes.error) {
          // A missing threshold is not worth blocking the rule editor — the dashboard falls back
          // to its own defaults, so the only loss is that this half of the form is absent.
          log.warn("stuck hours failed", { message: stuckRes.error });
        } else {
          setStuck(stuckRes.data);
        }
      }
      if (canSeeReport) await loadReport();
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [permsLoading, canSeeReport, loadReport]);

  async function save() {
    if (!rules) return;
    setSaving(true);
    setError(null);
    const { data, error: err } = await apiTry<ApprovalRules>("/api/approvals/rules", {
      method: "PUT",
      json: rules,
    });
    setSaving(false);
    if (err || !data) {
      log.warn("approval rule save failed", { message: err });
      setError(err ?? "Could not save the rule");
      return;
    }
    setRules(data);
    setBanner("Rule saved — the table below is recalculated from it");
    // The rule changes what counts, so the numbers must be read again, not patched.
    if (canSeeReport) await loadReport();
  }

  async function saveStuck() {
    if (!stuck) return;
    setSavingStuck(true);
    setError(null);
    const { data, error: err } = await apiTry<StuckHours>("/api/settings/stuck-hours", {
      method: "PUT",
      json: stuck,
    });
    setSavingStuck(false);
    if (err || !data) {
      log.warn("stuck hours save failed", { message: err });
      setError(err ?? "Could not save the thresholds");
      return;
    }
    setStuck(data);
    setBanner("Thresholds saved — the dashboard uses them on its next load");
  }

  if (loading) {
    return (
      <div className="space-y-2">
        <div className="h-7 w-40 bg-slate-100 rounded animate-pulse" />
        <div className="h-40 rounded-xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      <WorkbenchHeader
        backHref="/settings"
        backLabel="Settings"
        eyebrow="Governance & Thresholds"
        title="Approvals"
        subtitle="What counts as an approver error, who is making them, and when the dashboard flags items as stuck"
      />

      {banner && (
        <div className="flex items-start justify-between gap-2 rounded-lg border border-green-200 bg-green-50 p-3">
          <p className="text-xs text-green-800">{banner}</p>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss"
            className="text-green-700 hover:text-green-900 focus-ring rounded"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {rules && (
        <Card>
          <CardContent className="p-4 sm:p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-1">What counts as an error</h2>
            <p className="text-xs text-slate-500 mb-3">
              Every approval and every outcome is recorded whatever this says. These switches only
              decide what the rate counts.
            </p>

            <div className="space-y-2">
              {TOGGLES.map((t) => (
                <label
                  key={t.key}
                  className={`flex items-start gap-3 rounded-lg border p-3 ${canEdit ? "cursor-pointer hover:bg-slate-50/70" : "opacity-70"} border-slate-200 transition-colors`}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    disabled={!canEdit}
                    checked={Boolean(rules[t.key])}
                    onChange={(e) => setRules({ ...rules, [t.key]: e.target.checked })}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900">{t.label}</span>
                    <span className="block text-xs text-slate-500 mt-0.5">{t.help}</span>
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-sm font-semibold text-slate-900">How soon after an approval a correction counts</p>
              <p className="text-xs text-slate-500 mb-2.5">
                A miscount found two months later says nothing about who approved the shipment.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {WINDOWS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setRules({ ...rules, windowDays: d })}
                    className={`min-h-[44px] sm:min-h-[38px] rounded-lg border px-3.5 text-xs sm:text-sm font-semibold tabular-nums transition-colors focus-ring ${
                      rules.windowDays === d
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {d} day{d === 1 ? "" : "s"}
                  </button>
                ))}
              </div>
            </div>

            {canEdit && (
              <Button
                type="button"
                onClick={save}
                disabled={saving}
                className="mt-4 min-h-[44px] w-full bg-slate-900 hover:bg-slate-800 text-white"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <><Save className="h-4 w-4 mr-1.5" aria-hidden="true" /> Save rule</>}
              </Button>
            )}
            {!canEdit && (
              <p className="mt-3 text-xs text-slate-400">
                You can read this rule but not change it — that needs the settings edit permission.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {stuck && (
        <Card>
          <CardContent className="p-4 sm:p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-1">When the dashboard calls it stuck</h2>
            <p className="text-xs text-slate-500 mb-3">
              The Stuck row on the home screen counts what has been waiting longer than these. An
              outward whose floor is short is stuck from the moment it is scheduled — that one is
              not a matter of hours, so it has no setting here.
            </p>

            <div className="space-y-2">
              {STUCK_FIELDS.map((f) => (
                <div key={f.key} className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-slate-900">{f.label}</span>
                    <span className="block text-xs text-slate-500 mt-0.5">{f.help}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={720}
                      disabled={!canEdit}
                      value={stuck[f.key]}
                      aria-label={`${f.label} — hours`}
                      onChange={(e) => {
                        // Clamped to the same 1–720 the schema enforces, so the form cannot offer
                        // a value the server will reject. An empty box keeps the last number
                        // rather than becoming NaN mid-typing.
                        const n = parseInt(e.target.value, 10);
                        if (Number.isNaN(n)) return;
                        setStuck({ ...stuck, [f.key]: Math.min(720, Math.max(1, n)) });
                      }}
                      className="w-20 min-h-[44px] sm:min-h-[38px] rounded-lg border border-slate-200 px-2.5 text-right text-sm font-semibold tabular-nums focus-ring disabled:opacity-60"
                    />
                    <span className="text-xs font-medium text-slate-400">h</span>
                  </span>
                </div>
              ))}
            </div>

            {canEdit && (
              <Button
                type="button"
                onClick={saveStuck}
                disabled={savingStuck}
                className="mt-4 min-h-[44px] w-full bg-slate-900 hover:bg-slate-800 text-white"
              >
                {savingStuck ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <><Save className="h-4 w-4 mr-1.5" aria-hidden="true" /> Save thresholds</>}
              </Button>
            )}
            {!canEdit && (
              <p className="mt-3 text-xs text-slate-400">
                You can read these but not change them — that needs the settings edit permission.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {canSeeReport && report && (
        <Card>
          <CardContent className="p-4 sm:p-5">
            <h2 id="approver-error-rate-heading" className="text-sm font-bold text-slate-900 mb-1">
              Approver error rate
            </h2>
            <p className="text-xs text-slate-500 mb-3">
              Last <span className="tabular-nums font-semibold text-slate-700">{report.days}</span> days, applying the rule above.
              This is here to find a pattern, not to rank people.
            </p>

            {report.approvers.length === 0 ? (
              <p className="text-sm text-slate-500">Nobody has approved anything in this period.</p>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="approver-error-rate-heading"
                className="overflow-x-auto rounded-lg border border-slate-200"
              >
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-300 text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-600">
                    <tr className="text-left">
                      <th className="py-2.5 px-3">Approver</th>
                      <th className="py-2.5 px-3 text-right">Approvals</th>
                      <th className="py-2.5 px-3 text-right">Errors</th>
                      <th className="py-2.5 px-3 text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.approvers.map((row) => (
                      <tr key={row.approverId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <span className="block font-medium text-slate-900">{row.approverName}</span>
                          {row.totalErrors > 0 && (
                            <span className="block text-[11px] text-slate-500 tabular-nums">
                              {[
                                row.errors.corrections ? `${row.errors.corrections} corrected` : null,
                                row.errors.shortReceives ? `${row.errors.shortReceives} short` : null,
                                row.errors.reversals ? `${row.errors.reversals} reversed` : null,
                                row.errors.flags ? `${row.errors.flags} flagged` : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">{row.approvals}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">{row.totalErrors}</td>
                        <td
                          className={`py-2.5 px-3 text-right tabular-nums font-semibold ${
                            row.rate !== null && row.rate >= 0.2 ? "text-red-700" : "text-slate-900"
                          }`}
                        >
                          {row.rate === null ? "—" : `${Math.round(row.rate * 100)}%`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {report.unmatchedCorrections > 0 && (
              <p className="mt-3 text-xs text-slate-500">
                <span className="tabular-nums font-semibold text-slate-700">{report.unmatchedCorrections}</span> correction
                {report.unmatchedCorrections === 1 ? "" : "s"} matched no approval inside the window
                and count against nobody — stock that drifted with no approval behind it.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
