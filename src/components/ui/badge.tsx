import * as React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "danger" | "info";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-[22px] items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide",
        {
          "border-slate-200 bg-slate-100 text-slate-700": variant === "default",
          "border-green-200 bg-green-50 text-green-700": variant === "success",
          "border-amber-200 bg-amber-50 text-amber-800": variant === "warning",
          "border-red-200 bg-red-50 text-red-700": variant === "danger",
          "border-blue-200 bg-blue-50 text-blue-700": variant === "info",
        },
        className
      )}
      {...props}
    />
  );
}

export { Badge };
