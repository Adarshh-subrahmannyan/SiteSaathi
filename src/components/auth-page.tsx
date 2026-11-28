"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { AuthForm, type AuthMode } from "@/components/auth-form";

function BlueprintPanel() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="absolute -top-36 left-1/2 -translate-x-1/2 h-[480px] w-[720px] rounded-full bg-gradient-to-b from-primary-container/10 via-surface-container-high/30 to-transparent blur-3xl" />
      <div className="absolute bottom-4 right-1/4 h-[360px] w-[360px] rounded-full bg-primary-fixed/40 blur-3xl" />
    </div>
  );
}

export function AuthShell({
  children,
  maxWidthClass = "max-w-[420px]",
}: {
  children: ReactNode;
  maxWidthClass?: string;
}) {
  return (
    <main className="relative min-h-dvh bg-background overflow-hidden">
      <BlueprintPanel />

      <div className="relative z-10 flex flex-col items-center justify-center px-4 py-8 sm:px-8 sm:py-10">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link
            aria-label="SiteSaathi home"
            className="flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
            href="/"
          >
            <Image alt="" height={40} priority src="/site-mark.svg" width={40} />
            <span>
              <span className="block text-base font-semibold tracking-[-0.025em] text-foreground">
                SiteSaathi
              </span>
              <span className="mt-0.5 block text-[11px] text-muted">
                Site memory, made clear.
              </span>
            </span>
          </Link>
          <p className="mt-2 text-xs sm:text-sm text-muted leading-5">
            Site records are private to authorized team members.
          </p>
        </div>

        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className={`w-full ${maxWidthClass}`}
          initial={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </div>
    </main>
  );
}

export function AuthPage({
  mode,
  configured,
}: {
  mode: AuthMode;
  configured: boolean;
}) {
  return (
    <AuthShell>
      <AuthForm configured={configured} mode={mode} />
    </AuthShell>
  );
}
