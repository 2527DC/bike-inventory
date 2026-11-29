import * as React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "success" | "warning" | "outline" | "ghost" | "destructive" | "crimson";
  size?: "sm" | "md" | "lg";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", ...props }, ref) => {
    return (
      <button
        className={cn(
          "inline-flex items-center justify-center rounded-lg font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#185ad8] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
          {
            "bg-[#185ad8] text-white hover:bg-[#1047b3] active:bg-[#0c3a94] shadow-2xs":
              variant === "default" || variant === "primary",
            "bg-[#11633e] text-white hover:bg-[#0d4f31] active:bg-[#093c25] shadow-2xs":
              variant === "success",
            "bg-amber-500 text-slate-950 hover:bg-amber-600 active:bg-amber-700":
              variant === "warning",
            "border border-[#cbd6e5] bg-white text-[#18283e] hover:bg-[#f0f4fa] hover:border-[#9fb2cb]":
              variant === "outline",
            "text-[#526178] hover:bg-[#edf2fa] hover:text-[#18283e]": variant === "ghost",
            "bg-[#b32432] text-white hover:bg-[#931c28] active:bg-[#77151f]":
              variant === "destructive",
            "bg-red-700 text-white hover:bg-red-800": variant === "crimson",
          },
          {
            "h-8 px-3 text-xs": size === "sm",
            "h-10 px-4 text-sm": size === "md",
            "h-11 px-5 text-sm": size === "lg",
          },
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
export { Button };
