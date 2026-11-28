"use client";

import type { ArchitecturalBackgroundProps } from "./types";
import { cn } from "@/lib/utils";

export function ArchitecturalBackground({
  className,
}: ArchitecturalBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 overflow-hidden -z-10",
        className,
      )}
    >
      <div className="absolute -top-36 left-1/2 -translate-x-1/2 h-[480px] w-[720px] rounded-full bg-gradient-to-b from-white/[0.04] via-surface-container-high/20 to-transparent blur-3xl" />
      <div className="absolute bottom-4 right-1/4 h-[360px] w-[360px] rounded-full bg-white/[0.03] blur-3xl" />
    </div>
  );
}
