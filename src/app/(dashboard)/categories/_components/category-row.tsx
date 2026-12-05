"use client";

import {
  ChevronDown,
  ChevronRight,
  Check,
  GitMerge,
  Package,
  Pencil,
  Power,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CategoryTreeSelect, type CategoryTreeSelectRow } from "@/components/category-tree-select";
import { CategoryProductsPanel } from "./category-products-panel";

/** A row as GET /api/categories?includeInactive=1 returns it. */
export interface CategoryItem {
  id: string;
  name: string;
  description: string | null;
  reorderLevel: number;
  parentId: string | null;
  parent: { id: string; name: string } | null;
  /**
   * A category is never deleted (owner, 8 Sep 2026). Inactive hides it from every picker
   * and sets its products — and its sub-categories, with theirs — inactive; every row stays.
   */
  isActive: boolean;
  _count: { products: number; children: number };
  activeProductsCount?: number;
}

interface CategoryRowProps {
  category: CategoryItem;
  depth: number;
  /** Children shown under this row in the current filter — drives the chevron. */
  visibleChildren: number;
  expanded: boolean;
  onToggleExpand: () => void;
  /** The row's parent is hidden by the status filter, so say where it sits. */
  showParentHint: boolean;

  mayEdit: boolean;
  mayMerge: boolean;
  busy: boolean;

  editing: boolean;
  draftName: string;
  onDraftName: (v: string) => void;
  draftParentId: string | null;
  onDraftParentId: (v: string | null) => void;
  /** Rows the parent picker may offer (active, plus the current parent). */
  parentOptions: CategoryTreeSelectRow[];
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;

  merging: boolean;
  mergeTargets: CategoryTreeSelectRow[];
  mergeTarget: string;
  onMergeTarget: (v: string) => void;
  onStartMerge: () => void;
  onMerge: () => void;
  onCancelMerge: () => void;

  onToggleActive: () => void;

  productsOpen: boolean;
  onToggleProducts: () => void;
  onStartAiAudit: () => void;
  onProductsChanged: () => void;
}

/** Indentation per tree level. Capped so a deep branch still fits a 375px screen. */
const indent = (depth: number) => Math.min(depth, 4) * 16;

export function CategoryRow(props: CategoryRowProps) {
  const {
    category: c, depth, visibleChildren, expanded, onToggleExpand, showParentHint,
    mayEdit, mayMerge, busy, editing, merging,
  } = props;

  const activeProductCount = c.activeProductsCount ?? c._count.products;

  return (
    <Card className={c.isActive ? "" : "opacity-60"} style={{ marginLeft: indent(depth) }}>
      <CardContent className="p-3">
        {editing ? (
          <div className="flex flex-col gap-2">
            <Input
              value={props.draftName}
              onChange={(e) => props.onDraftName(e.target.value)}
              className="min-h-[40px]"
              aria-label="Category name"
              autoFocus
            />
            <div>
              <label htmlFor={`parent-${c.id}`} className="text-[10px] font-medium text-slate-500 uppercase tracking-wide">
                Parent
              </label>
              <CategoryTreeSelect
                id={`parent-${c.id}`}
                categories={props.parentOptions}
                value={props.draftParentId}
                onChange={props.onDraftParentId}
                // Itself and everything under it are left out: either would make a loop.
                excludeIds={[c.id]}
                placeholder="Top level (no parent)"
              />
            </div>
            <div className="flex gap-1.5 justify-end">
              <Button size="sm" onClick={props.onSaveEdit} disabled={busy} aria-label="Save">
                <Check className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="outline" onClick={props.onCancelEdit} aria-label="Cancel">
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2">
            <div className="flex items-start sm:items-center gap-2 flex-1 min-w-0">
              {visibleChildren > 0 ? (
                <button
                  type="button"
                  onClick={onToggleExpand}
                  aria-expanded={expanded}
                  aria-label={`${expanded ? "Collapse" : "Expand"} ${c.name}`}
                  className="-ml-1 min-h-[36px] min-w-[28px] inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 focus-ring shrink-0"
                >
                  {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              ) : (
                <Tag className="h-4 w-4 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-slate-900 break-words">{c.name}</p>
                  {!c.isActive && <Badge variant="danger" className="text-[10px]">Inactive</Badge>}
                  <button
                    type="button"
                    onClick={props.onToggleProducts}
                    disabled={c._count.products === 0}
                    title={c._count.products > 0 ? "Inspect products in this category" : "No products in this category"}
                    className="inline-flex items-center focus-ring rounded-full cursor-pointer disabled:cursor-default"
                  >
                    <Badge
                      variant={
                        activeProductCount === 0
                          ? c.isActive
                            ? "warning"
                            : "default"
                          : "info"
                      }
                      className="text-[10px] tabular-nums"
                    >
                      {activeProductCount} active
                      {c._count.products !== activeProductCount ? ` / ${c._count.products} total` : ""}
                    </Badge>
                  </button>
                  {c._count.children > 0 && (
                    <Badge variant="default" className="text-[10px] tabular-nums">
                      {c._count.children} sub
                    </Badge>
                  )}
                </div>
                {((showParentHint && c.parent) || c.description) && (
                  <p className="text-[11px] text-slate-500 mt-0.5 break-words">
                    {[showParentHint && c.parent ? `in ${c.parent.name}` : null, c.description]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
            </div>

            {/* Action bar: spacious labelled row on mobile (<sm), compact icon cluster on desktop (>=sm) */}
            <div className="pt-2 border-t border-slate-100 sm:pt-0 sm:border-t-0 flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-1">
                {c._count.products > 0 && (
                  <button
                    type="button"
                    onClick={props.onToggleProducts}
                    aria-label={props.productsOpen ? `Hide products in ${c.name}` : `Inspect products in ${c.name}`}
                    className={`min-h-[36px] px-2.5 sm:px-0 sm:min-w-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors focus-ring cursor-pointer ${
                      props.productsOpen
                        ? "border-[#185ad8] bg-[#185ad8] text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 sm:bg-white"
                    }`}
                  >
                    <Package className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">{props.productsOpen ? "Hide" : "Inspect"}</span>
                  </button>
                )}
                {mayEdit && activeProductCount > 0 && c.isActive && (
                  <button
                    type="button"
                    onClick={props.onStartAiAudit}
                    aria-label={`AI audit products in ${c.name}`}
                    className="min-h-[36px] px-2.5 sm:px-0 sm:min-w-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#d5e4ff] bg-[#edf4ff] text-[#185ad8] hover:bg-blue-100/80 text-xs font-semibold transition-colors focus-ring cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span className="sm:hidden">AI Check</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1">
                {mayEdit && (
                  <IconBtn label={`Edit ${c.name}`} onClick={props.onStartEdit}>
                    <Pencil className="h-3.5 w-3.5" />
                  </IconBtn>
                )}
                {mayMerge && props.mergeTargets.some((t) => t.id !== c.id) && (
                  <IconBtn label={`Merge ${c.name} into another category`} onClick={props.onStartMerge}>
                    <GitMerge className="h-3.5 w-3.5" />
                  </IconBtn>
                )}
                {mayEdit && (
                  <IconBtn
                    label={c.isActive ? `Deactivate ${c.name}` : `Activate ${c.name}`}
                    tone={c.isActive ? "amber" : "green"}
                    disabled={busy}
                    onClick={props.onToggleActive}
                  >
                    <Power className="h-3.5 w-3.5" />
                  </IconBtn>
                )}
              </div>
            </div>
          </div>
        )}

        {merging && (
          <div className="mt-2 pt-2 border-t border-slate-200">
            <p className="text-[11px] text-slate-600 mb-1.5">
              Move {c._count.products} product{c._count.products === 1 ? "" : "s"} from{" "}
              <strong>{c.name}</strong> into another category, then delete <strong>{c.name}</strong>.
              This cannot be undone.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <CategoryTreeSelect
                className="flex-1"
                categories={props.mergeTargets}
                value={props.mergeTarget || null}
                onChange={(id) => props.onMergeTarget(id ?? "")}
                excludeIds={[c.id]}
                placeholder="Merge into…"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={props.onMerge} disabled={!props.mergeTarget || busy}>
                  {busy ? "Merging…" : "Merge"}
                </Button>
                <Button size="sm" variant="outline" onClick={props.onCancelMerge}>
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
        {props.productsOpen && (
          <CategoryProductsPanel
            categoryId={c.id}
            categoryName={c.name}
            mayEdit={mayEdit}
            activeCategories={props.mergeTargets}
            onChanged={props.onProductsChanged}
          />
        )}
      </CardContent>
    </Card>
  );
}

function IconBtn({
  label, onClick, children, tone, disabled,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  /** amber = about to take something away, green = about to bring it back, blue = inspect / AI. */
  tone?: "amber" | "green" | "blue";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border transition-colors hover:bg-slate-50 disabled:opacity-40 focus-ring cursor-pointer ${
        tone === "amber"
          ? "border-slate-200 text-amber-600"
          : tone === "green"
            ? "border-slate-200 text-green-600"
            : tone === "blue"
              ? "border-[#d5e4ff] bg-[#edf4ff]/70 text-[#185ad8] hover:bg-[#edf4ff]"
              : "border-slate-200 text-slate-600"
      }`}
    >
      {children}
    </button>
  );
}
