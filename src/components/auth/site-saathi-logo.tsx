"use client";

import { HardHat } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function SiteSaathiLogo({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: { box: "size-9", icon: 18, title: "text-base", subtitle: "text-[10px]" },
    md: { box: "size-12", icon: 24, title: "text-xl", subtitle: "text-xs" },
    lg: { box: "size-14", icon: 28, title: "text-2xl", subtitle: "text-xs" },
  } as const;

  const s = sizes[size];

  return (
    <Link
      aria-label="SiteSaathi home"
      className={cn(
        "inline-flex flex-col items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary-container/70 focus-visible:ring-offset-2",
        className,
      )}
      href="/welcome"
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-2xl bg-white text-[#12131a] shadow-md",
          s.box,
        )}
      >
        <HardHat aria-hidden="true" size={s.icon} strokeWidth={2} />
      </span>
      <span className="flex flex-col items-center leading-tight">
        <span className={cn("block font-display font-bold tracking-tight text-foreground", s.title)}>
          Site<span className="text-white">Saathi</span>
        </span>
        <span className={cn("mt-0.5 block text-muted", s.subtitle)}>
          Voice-first site memory, made clear.
        </span>
      </span>
    </Link>
  );
}
