import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold leading-5 whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border border-white/[0.1] bg-elevated text-foreground",
        accent: "border border-accent/30 bg-accent/[0.12] text-accent",
        info: "border border-info/30 bg-info/[0.12] text-info",
        warning: "border border-warning/30 bg-warning/[0.12] text-warning",
        danger: "border border-danger/30 bg-danger/[0.12] text-danger",
        outline: "border border-white/[0.14] bg-transparent text-muted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
