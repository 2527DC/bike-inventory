"use client";

import { useState, useRef, useEffect } from "react";
import { Store, Warehouse, ChevronDown, Check } from "lucide-react";

export type LocationKind = "FLOOR" | "GODOWN" | string | null | undefined;

export function isShowroomLocation(kind: LocationKind): boolean {
  return String(kind || "").toUpperCase() === "FLOOR";
}

export function locationKindLabel(kind: LocationKind): string {
  return isShowroomLocation(kind) ? "Showroom" : "Warehouse (Godown)";
}

/**
 * Distinct, high-contrast visual icon box so floor/warehouse staff instantly distinguish a
 * Retail Floor (Showroom — cobalt Store icon) from a Warehouse (Godown — amber Warehouse icon)
 * without having to read long location codes.
 */
export function LocationIconBox({
  kind,
  size = "md",
  className = "",
}: {
  kind: LocationKind;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  const isFloor = isShowroomLocation(kind);
  const box =
    size === "xs"
      ? "h-5 w-5 rounded"
      : size === "sm"
        ? "h-7 w-7 rounded-lg"
        : "h-10 w-10 rounded-xl";
  const iconSize = size === "xs" ? "h-3 w-3" : size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5";

  return (
    <span
      aria-hidden="true"
      title={locationKindLabel(kind)}
      className={`inline-flex items-center justify-center shrink-0 border ${
        isFloor
          ? "bg-blue-50 border-blue-200 text-[#185ad8]"
          : "bg-amber-50 border-amber-200 text-amber-700"
      } ${box} ${className}`}
    >
      {isFloor ? <Store className={iconSize} /> : <Warehouse className={iconSize} />}
    </span>
  );
}

/** Compact inline badge with Showroom vs Warehouse icon + short type label. */
export function LocationKindPill({
  kind,
  name,
  className = "",
}: {
  kind: LocationKind;
  name?: string;
  className?: string;
}) {
  const isFloor = isShowroomLocation(kind);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
        isFloor
          ? "bg-blue-50 border-blue-200 text-[#185ad8]"
          : "bg-amber-50 border-amber-200 text-amber-800"
      } ${className}`}
    >
      {isFloor ? <Store className="h-3 w-3 shrink-0" aria-hidden="true" /> : <Warehouse className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span className="truncate">{name || (isFloor ? "Showroom" : "Warehouse")}</span>
    </span>
  );
}

export interface SelectableLocation {
  id: string;
  name: string;
  kind: "FLOOR" | "GODOWN" | string;
}

/**
 * Mobile & Desktop custom location picker that replaces native `<select>` popups (which hide
 * icons in OS dropdowns) with a clean sheet/dropdown showing Showroom vs Warehouse icon boxes.
 */
export function LocationPicker({
  id,
  label,
  value,
  options,
  onChange,
  compact = false,
}: {
  id?: string;
  label?: string;
  value: string;
  options: SelectableLocation[];
  onChange: (locationId: string) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.id === value) ?? options[0] ?? null;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!selected) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label || "Select location"}
        onClick={() => setOpen((v) => !v)}
        className={
          compact
            ? "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5 min-h-[38px] text-xs font-semibold text-slate-900 hover:border-slate-400 transition-colors cursor-pointer"
            : "w-full min-h-[54px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 flex items-center justify-between gap-3 text-left hover:border-slate-900 transition-colors cursor-pointer"
        }
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <LocationIconBox kind={selected.kind} size={compact ? "xs" : "sm"} />
          <div className="min-w-0">
            <p className={compact ? "text-xs font-semibold text-slate-900 truncate max-w-[145px]" : "text-sm font-semibold text-slate-900 truncate"}>
              {selected.name}
            </p>
            {!compact && (
              <p className={`text-[11px] font-medium ${isShowroomLocation(selected.kind) ? "text-[#185ad8]" : "text-amber-700"}`}>
                {locationKindLabel(selected.kind)}
              </p>
            )}
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label || "Locations"}
          className={`absolute z-50 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-xl p-1.5 space-y-1 ${
            compact ? "right-0 w-64" : "left-0 right-0"
          }`}
        >
          {options.map((opt) => {
            const isActive = opt.id === selected.id;
            const isFloor = isShowroomLocation(opt.kind);
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
                className={`w-full rounded-lg px-2.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                  isActive ? "bg-slate-900 text-white" : "hover:bg-slate-50 text-slate-900"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <LocationIconBox kind={opt.kind} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{opt.name}</p>
                    <p
                      className={`text-[10px] font-medium ${
                        isActive
                          ? "text-slate-300"
                          : isFloor
                            ? "text-[#185ad8]"
                            : "text-amber-700"
                      }`}
                    >
                      {locationKindLabel(opt.kind)}
                    </p>
                  </div>
                </div>
                {isActive && <Check className="h-4 w-4 text-white shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
