"use client";

import { JOB_STATUS } from "@/lib/services/constants";

export default function StatusFilter({
  selected,
  onChange,
  counts,
  hideEmpty = false,
}: {
  selected: string | null;
  onChange: (status: string | null) => void;
  counts: Record<string, number>;
  hideEmpty?: boolean;
}) {
  const statuses = Object.entries(JOB_STATUS)
    .map(([key, val]) => ({ key, emoji: val.emoji, label: val.label }))
    .filter((s) => !hideEmpty || (counts[s.key] || 0) > 0 || selected === s.key);

  const overdueCount = counts["OVERDUE"] || 0;

  return (
    <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
      {statuses.map((s) => {
        const count = s.key ? (counts[s.key] || 0) : Object.values(counts).reduce((a, b) => a + b, 0);
        const active = selected === s.key;
        return (
          <button
            key={s.key || "all"}
            type="button"
            onClick={() => onChange(s.key)}
            className={`shrink-0 min-h-[44px] sm:min-h-[36px] flex items-center gap-1.5 px-3.5 rounded-full font-semibold text-xs border transition-colors focus-ring ${
              active
                ? "bg-[#185ad8] text-white border-[#185ad8]"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
            }`}
          >
            <span aria-hidden="true">{s.emoji}</span>
            <span>{s.label}</span>
            <span
              className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                active ? "bg-[#1047b3] text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
      {overdueCount > 0 && (
        <button
          type="button"
          onClick={() => onChange("OVERDUE")}
          className={`shrink-0 min-h-[44px] sm:min-h-[36px] flex items-center gap-1.5 px-3.5 rounded-full font-semibold text-xs border transition-colors focus-ring ${
            selected === "OVERDUE"
              ? "bg-red-700 text-white border-red-700"
              : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
          }`}
        >
          <span aria-hidden="true">🚨</span>
          <span>Overdue</span>
          <span
            className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
              selected === "OVERDUE" ? "bg-red-800 text-white" : "bg-red-100 text-red-800"
            }`}
          >
            {overdueCount}
          </span>
        </button>
      )}
    </div>
  );
}
