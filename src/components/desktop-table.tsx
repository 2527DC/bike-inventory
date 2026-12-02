"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export interface Column<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
  headClassName?: string;
}

interface DesktopTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  rowHref?: (row: T) => string;
  onRowClick?: (row: T) => void;
  className?: string;
  emptyText?: string;
}

export function DesktopTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  onRowClick,
  className,
  emptyText = "Nothing to show",
}: DesktopTableProps<T>) {
  const router = useRouter();
  const clickable = !!rowHref || !!onRowClick;

  const handleClick = (row: T) => {
    if (onRowClick) return onRowClick(row);
    if (rowHref) router.push(rowHref(row));
  };

  return (
    <div
      role="region"
      aria-label="Desktop data table"
      tabIndex={0}
      className={cn(
        "overflow-x-auto rounded-lg border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-blue-600",
        className
      )}
    >
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-300 bg-slate-50">
            {columns.map((c, i) => (
              <th
                key={i}
                className={cn(
                  "px-3.5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-600 whitespace-nowrap",
                  c.headClassName ?? c.className
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/80">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-3.5 py-8 text-center text-sm text-slate-400">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={clickable ? () => handleClick(row) : undefined}
                className={cn(
                  "transition-colors",
                  clickable && "cursor-pointer hover:bg-slate-50/90"
                )}
              >
                {columns.map((c, i) => (
                  <td key={i} className={cn("px-3.5 py-2.5 align-middle text-slate-800", c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
