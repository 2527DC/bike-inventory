"use client";

import { useState, useEffect } from "react";
import { Sparkles, CheckCircle2, X, Loader2, ArrowRight, Power, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CategoryTreeSelect, type CategoryTreeSelectRow } from "@/components/category-tree-select";
import { apiFetch } from "@/lib/api-client";

export interface AiAuditIssue {
  productId: string;
  sku: string;
  name: string;
  brandName: string | null;
  currentStock: number;
  action: "MOVE" | "DEACTIVATE";
  suggestedCategoryId: string | null;
  suggestedCategoryName: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  reason: string;
}

interface AiAuditResponse {
  categoryId: string;
  categoryName: string;
  totalInCategory: number;
  auditedCount: number;
  nextOffset: number | null;
  issues: AiAuditIssue[];
}

interface EditableDecision {
  selected: boolean;
  action: "MOVE" | "DEACTIVATE";
  targetCategoryId: string | null;
}

interface Props {
  categoryId: string;
  categoryName: string;
  activeCategories: CategoryTreeSelectRow[];
  onClose: () => void;
  onApplied: () => void;
}

export function AiAuditModal({
  categoryId,
  categoryName,
  activeCategories,
  onClose,
  onApplied,
}: Props) {
  const [offset, setOffset] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiAuditResponse | null>(null);
  const [decisions, setDecisions] = useState<Record<string, EditableDecision>>({});
  const [applying, setApplying] = useState(false);
  const [appliedMsg, setAppliedMsg] = useState<string | null>(null);

  const requestKey = `${categoryId}|${offset}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;

    apiFetch<AiAuditResponse>("/api/categories/ai-audit", {
      method: "POST",
      json: { categoryId, offset, limit: 50 },
    })
      .then((res) => {
        if (cancelled) return;
        setError(null);
        setAppliedMsg(null);
        setResult(res);
        const init: Record<string, EditableDecision> = {};
        for (const issue of res.issues) {
          init[issue.productId] = {
            selected: issue.confidence === "HIGH",
            action: issue.action,
            targetCategoryId: issue.suggestedCategoryId,
          };
        }
        setDecisions(init);
        setLoadedKey(requestKey);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "AI category audit failed");
        setLoadedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId, offset, requestKey]);

  const issues = result?.issues ?? [];
  const selectedItems = issues
    .map((issue) => ({ issue, d: decisions[issue.productId] }))
    .filter(({ d }) => d?.selected && (d.action === "DEACTIVATE" || Boolean(d.targetCategoryId)));

  async function applySelected() {
    if (selectedItems.length === 0) return;
    setApplying(true);
    setError(null);
    try {
      const res = await apiFetch<{ moved: number; deactivated: number; activated: number }>(
        "/api/categories/bulk-assign",
        {
          method: "POST",
          json: {
            items: selectedItems.map(({ issue, d }) => ({
              productId: issue.productId,
              action: d.action,
              ...(d.action === "MOVE" ? { targetCategoryId: d.targetCategoryId } : {}),
            })),
          },
        }
      );
      const parts: string[] = [];
      if (res.moved > 0) parts.push(`Moved ${res.moved}`);
      if (res.deactivated > 0) parts.push(`Deactivated ${res.deactivated}`);
      setAppliedMsg(parts.join(" · ") || "Updated");
      const appliedIds = new Set(selectedItems.map(({ issue }) => issue.productId));
      setResult((prev) =>
        prev ? { ...prev, issues: prev.issues.filter((i) => !appliedIds.has(i.productId)) } : prev
      );
      onApplied();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply changes");
    } finally {
      setApplying(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-audit-title"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[90dvh] flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-8 w-8 rounded-lg bg-[#edf4ff] text-[#185ad8] inline-flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 id="ai-audit-title" className="text-sm font-bold text-slate-900 truncate">
                AI Category Check · {categoryName}
              </h2>
              <p className="text-[11px] text-slate-500">
                Review &amp; approve suggestions before anything moves
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI audit"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-[#185ad8]" />
              <p className="text-sm font-semibold text-slate-800">
                Checking active products in &ldquo;{categoryName}&rdquo;…
              </p>
              <p className="text-xs text-slate-500">
                Looking for E-cycles, mismatched wheel sizes, spares, or non-sellable expenses
              </p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>AI check could not complete</span>
              </div>
              <p>{error}</p>
            </div>
          ) : (
            <>
              {result && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600 tabular-nums">
                  <span>
                    Audited <strong>{result.auditedCount}</strong> of{" "}
                    <strong>{result.totalInCategory}</strong> active products (from #{offset + 1})
                  </span>
                  {result.nextOffset !== null && (
                    <button
                      type="button"
                      onClick={() => setOffset(result.nextOffset!)}
                      className="font-semibold text-[#185ad8] hover:underline cursor-pointer"
                    >
                      Check next 50 →
                    </button>
                  )}
                </div>
              )}

              {appliedMsg && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-800 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{appliedMsg}</span>
                </div>
              )}

              {issues.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <CheckCircle2 className="h-9 w-9 text-green-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-900">
                    All checked products fit &ldquo;{categoryName}&rdquo;
                  </p>
                  <p className="text-xs text-slate-500">
                    No misplaced E-cycles, spares, or non-relevant items flagged in this batch.
                  </p>
                  {result && result.nextOffset !== null && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="mt-2"
                      onClick={() => setOffset(result.nextOffset!)}
                    >
                      Check Next 50 Products
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {issues.map((issue) => {
                    const d = decisions[issue.productId] ?? {
                      selected: false,
                      action: issue.action,
                      targetCategoryId: issue.suggestedCategoryId,
                    };
                    return (
                      <div
                        key={issue.productId}
                        className={`rounded-xl border p-3 space-y-2.5 transition-colors ${
                          d.selected ? "border-[#185ad8]/50 bg-[#edf4ff]/40" : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={d.selected}
                            onChange={(e) =>
                              setDecisions((prev) => ({
                                ...prev,
                                [issue.productId]: { ...d, selected: e.target.checked },
                              }))
                            }
                            aria-label={`Approve suggestion for ${issue.name}`}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#185ad8] focus:ring-[#185ad8]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs sm:text-sm font-semibold text-slate-900 break-words">
                                {issue.name}
                              </p>
                              <Badge
                                variant={
                                  issue.confidence === "HIGH"
                                    ? "success"
                                    : issue.confidence === "MEDIUM"
                                      ? "warning"
                                      : "default"
                                }
                                className="text-[10px]"
                              >
                                {issue.confidence}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                              {issue.sku}
                              {issue.brandName ? ` · ${issue.brandName}` : ""} · Stock: {issue.currentStock}
                            </p>
                            <p className="text-xs text-slate-600 mt-1">{issue.reason}</p>
                          </div>
                        </div>

                        <div className="pl-6 flex flex-col sm:flex-row gap-2 sm:items-center">
                          <select
                            value={d.action}
                            onChange={(e) =>
                              setDecisions((prev) => ({
                                ...prev,
                                [issue.productId]: {
                                  ...d,
                                  action: e.target.value as "MOVE" | "DEACTIVATE",
                                },
                              }))
                            }
                            aria-label="Action"
                            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800"
                          >
                            <option value="MOVE">Move to Category</option>
                            <option value="DEACTIVATE">Deactivate Product</option>
                          </select>

                          {d.action === "MOVE" && (
                            <div className="flex-1 min-w-[200px]">
                              <CategoryTreeSelect
                                categories={activeCategories}
                                value={d.targetCategoryId}
                                onChange={(val) =>
                                  setDecisions((prev) => ({
                                    ...prev,
                                    [issue.productId]: {
                                      ...d,
                                      targetCategoryId: val,
                                      selected: val ? true : d.selected,
                                    },
                                  }))
                                }
                                excludeIds={[categoryId]}
                                placeholder={
                                  issue.suggestedCategoryName
                                    ? `Suggested: ${issue.suggestedCategoryName}`
                                    : "Pick target category…"
                                }
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0 rounded-b-2xl">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <div className="flex items-center gap-2">
            {!loading && result && result.nextOffset !== null && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={applying}
                onClick={() => setOffset(result.nextOffset!)}
              >
                Next 50 →
              </Button>
            )}
            {issues.length > 0 && (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={selectedItems.length === 0 || applying}
                onClick={() => void applySelected()}
              >
                {applying ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> Applying…
                  </>
                ) : (
                  <>
                    {selectedItems.some((s) => s.d.action === "MOVE") ? (
                      <ArrowRight className="h-3.5 w-3.5 mr-1" />
                    ) : (
                      <Power className="h-3.5 w-3.5 mr-1" />
                    )}
                    Apply Selected ({selectedItems.length})
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
