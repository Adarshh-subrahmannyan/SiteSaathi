"use client";

/**
 * StatusBadge — shared trust-status indicator for site records.
 *
 * Follows design.md "Evidence status — visual language":
 * - Reported   : Info #7FB7E8, outlined badge, no motion
 * - Documented : Info #7FB7E8, filled badge with Paperclip icon
 * - Confirmed  : Primary #72D6B0, solid badge with Check icon + one-time settle animation on change
 * - Disputed   : Danger #E47D7D, solid badge with AlertTriangle icon + single gentle shake on change
 *
 * Always renders icon + short text label (<= 20 chars), never color alone.
 */

import { AlertTriangle, Check, Clock, Paperclip } from "lucide-react";
import { motion } from "motion/react";
import type { SiteEventStatus } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

type StatusVariant = SiteEventStatus | "pending_review";

const statusConfig: Record<
  StatusVariant,
  {
    label: string;
    icon: React.ElementType;
    className: string;
  }
> = {
  reported: {
    label: "Reported",
    icon: Clock,
    className: "border border-outline/60 bg-transparent text-muted",
  },
  documented: {
    label: "Documented",
    icon: Paperclip,
    className: "border border-outline-variant bg-surface-container-highest text-foreground",
  },
  confirmed: {
    label: "Confirmed",
    icon: Check,
    className: "border border-white bg-white text-[#12131a]",
  },
  disputed: {
    label: "Disputed",
    icon: AlertTriangle,
    className: "border border-white/80 bg-white/10 text-white",
  },
  pending_review: {
    label: "Needs review",
    icon: Clock,
    className: "border border-white/35 bg-surface-container-high text-foreground",
  },
};

export function StatusBadge({
  status,
  animateChange = false,
  className = "",
}: {
  status: StatusVariant;
  /** Set true only at the moment a record transitions to confirmed or disputed. */
  animateChange?: boolean;
  className?: string;
}) {
  const entry = statusConfig[status] ?? statusConfig.reported;
  const Icon = entry.icon;

  const badgeClasses = cn(
    "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider leading-5 whitespace-nowrap",
    entry.className,
    className,
  );

  if (animateChange && status === "confirmed") {
    return (
      <motion.span
        animate={{ scale: [1, 1.07, 1] }}
        className={badgeClasses}
        initial={{ scale: 0.94 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
        <Icon aria-hidden="true" size={11} strokeWidth={2.4} />
        {entry.label}
      </motion.span>
    );
  }

  if (animateChange && status === "disputed") {
    return (
      <motion.span
        animate={{ x: [0, -5, 5, -4, 4, 0] }}
        className={badgeClasses}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <Icon aria-hidden="true" size={11} strokeWidth={2.4} />
        {entry.label}
      </motion.span>
    );
  }

  return (
    <span className={badgeClasses}>
      <Icon aria-hidden="true" size={11} strokeWidth={2.4} />
      {entry.label}
    </span>
  );
}
