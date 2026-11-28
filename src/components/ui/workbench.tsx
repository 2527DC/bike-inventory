import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Shared Stitch Workbench Header (`S002 W`, `S041 W`, `S019 W`, `S125 W`).
 * Renders module eyebrow/breadcrumb, high-contrast title, live badge, subtitle, and primary/secondary actions.
 */
export interface WorkbenchHeaderProps {
  eyebrow?: string;
  title: React.ReactNode;
  badge?: React.ReactNode;
  subtitle?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function WorkbenchHeader({
  eyebrow,
  title,
  badge,
  subtitle,
  backHref,
  backLabel = "Back",
  actions,
  className,
}: WorkbenchHeaderProps) {
  return (
    <div className={cn("flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3", className)}>
      <div className="min-w-0">
        {backHref && (
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-1.5 focus-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        )}
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400 mb-0.5">
            {eyebrow}
          </p>
        )}
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 text-balance">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

export type KpiTone = "neutral" | "danger" | "warning" | "success" | "info";

export interface KpiTileProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: KpiTone;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}

const KPI_TONE_BORDER: Record<KpiTone, string> = {
  neutral: "border-slate-200 bg-white",
  danger: "border-red-200 bg-red-50/40",
  warning: "border-amber-200 bg-amber-50/40",
  success: "border-green-200 bg-green-50/40",
  info: "border-blue-200 bg-blue-50/40",
};

const KPI_TONE_VALUE: Record<KpiTone, string> = {
  neutral: "text-slate-900",
  danger: "text-red-700",
  warning: "text-amber-800",
  success: "text-green-700",
  info: "text-blue-700",
};

const KPI_TONE_ICON: Record<KpiTone, string> = {
  neutral: "bg-slate-100 text-slate-600",
  danger: "bg-red-100 text-red-700",
  warning: "bg-amber-100 text-amber-800",
  success: "bg-green-100 text-green-700",
  info: "bg-blue-100 text-blue-700",
};

export function KpiTile({
  label,
  value,
  hint,
  badge,
  icon,
  tone = "neutral",
  href,
  onClick,
  active,
  className,
}: KpiTileProps) {
  const inner = (
    <div
      className={cn(
        "rounded-lg border p-3.5 h-full flex flex-col justify-between gap-2 transition-colors",
        KPI_TONE_BORDER[tone],
        active && "ring-2 ring-slate-900 border-slate-900",
        (href || onClick) && "hover:border-slate-300 cursor-pointer",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500 leading-tight">
          {label}
        </span>
        {icon && (
          <span
            className={cn(
              "h-7 w-7 rounded-md inline-flex items-center justify-center shrink-0",
              KPI_TONE_ICON[tone]
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>
      <div>
        <p className={cn("text-xl sm:text-2xl font-bold tabular-nums tracking-tight leading-none", KPI_TONE_VALUE[tone])}>
          {value}
        </p>
        {(hint || badge) && (
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            {hint ? <span className="truncate">{hint}</span> : <span />}
            {badge}
          </div>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full focus-ring rounded-lg">
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full text-left h-full focus-ring rounded-lg">
        {inner}
      </button>
    );
  }
  return inner;
}
