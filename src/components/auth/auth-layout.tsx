"use client";

import { type ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { SiteSaathiLogo } from "./site-saathi-logo";
import { ArchitecturalBackground } from "./architectural-background";

interface AuthLayoutProps {
  children: ReactNode;
  variant?: "welcome" | "login" | "signup";
  maxWidthClass?: string;
}

export function AuthLayout({
  children,
  variant = "login",
  maxWidthClass = "max-w-[460px]",
}: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background text-foreground">
      <ArchitecturalBackground variant={variant} />

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex flex-col items-center text-center">
          <SiteSaathiLogo size="md" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className={cn(
            "w-full rounded-xl border border-outline-variant/45 bg-surface p-6 sm:p-8 shadow-[0_20px_45px_-12px_rgba(11,28,48,0.08),0_4px_16px_rgba(11,28,48,0.03)]",
            maxWidthClass,
          )}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}
