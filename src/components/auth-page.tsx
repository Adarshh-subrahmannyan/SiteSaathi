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
      className="pointer-events-none absolute inset-0 flex flex-col justify-between overflow-hidden p-10"
    >
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.07]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            height="40"
            id="auth-grid"
            patternUnits="userSpaceOnUse"
            width="40"
          >
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="#7fb7e8"
              strokeWidth="0.5"
            />
          </pattern>
          <pattern
            height="200"
            id="auth-grid-major"
            patternUnits="userSpaceOnUse"
            width="200"
          >
            <rect fill="url(#auth-grid)" height="200" width="200" />
            <path
              d="M 200 0 L 0 0 0 200"
              fill="none"
              stroke="#7fb7e8"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect fill="url(#auth-grid-major)" height="100%" width="100%" />
      </svg>

      <div className="absolute left-8 top-8 h-8 w-8 border-l border-t border-info/30" />
      <div className="absolute right-8 top-8 h-8 w-8 border-r border-t border-info/30" />
      <div className="absolute bottom-8 left-8 h-8 w-8 border-b border-l border-info/30" />
      <div className="absolute bottom-8 right-8 h-8 w-8 border-b border-r border-info/30" />

      <div className="relative mt-auto space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-info/70">
          Field tool for site teams
        </p>
        <p className="max-w-xs text-sm leading-6 text-muted">
          Voice-first daily updates. Distinct reported and confirmed records.
          Evidence that stays with the job.
        </p>
      </div>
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
    <main className="flex min-h-dvh bg-background">
      <div className="relative hidden w-[420px] shrink-0 flex-col border-r border-white/[0.07] bg-surface lg:flex">
        <BlueprintPanel />
        <div className="relative z-10 p-8">
          <Link
            aria-label="SiteSaathi home"
            className="inline-flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
            href="/"
          >
            <Image alt="" height={36} priority src="/site-mark.svg" width={36} />
            <span>
              <span className="block text-sm font-semibold tracking-[-0.025em] text-foreground">
                SiteSaathi
              </span>
              <span className="mt-0.5 block text-[11px] text-muted">
                Site memory, made clear
              </span>
            </span>
          </Link>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-8 sm:py-10">
        <div className="mb-7 flex flex-col items-center text-center lg:hidden">
          <Link
            aria-label="SiteSaathi home"
            className="flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
            href="/"
          >
            <Image alt="" height={40} priority src="/site-mark.svg" width={40} />
            <span className="text-base font-semibold tracking-[-0.025em] text-foreground">
              SiteSaathi
            </span>
          </Link>
          <p className="mt-2 text-sm text-muted">Site memory, made clear.</p>
        </div>

        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className={`w-full ${maxWidthClass}`}
          initial={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {children}
        </motion.div>

        <p className="mt-6 max-w-sm text-center text-xs leading-5 text-muted">
          Site records are private to authorized team members.
        </p>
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
