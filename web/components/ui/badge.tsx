import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "default"
  | "primary"
  | "success"
  | "danger"
  | "info"
  | "neutral";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-[#FEF9C3] text-[#1F2937] border border-[#FDE68A]",
  primary: "bg-[#FACC15] text-[#1F2937] border border-[#EAB308]/50",
  success: "bg-emerald-50 text-[#16A34A] border border-emerald-200",
  danger: "bg-red-50 text-[#DC2626] border border-red-200",
  info: "bg-blue-50 text-[#2563EB] border border-blue-200",
  neutral: "bg-slate-100 text-[#1F2937] border border-slate-200",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        BADGE_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
