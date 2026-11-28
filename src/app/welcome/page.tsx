import { ArrowRight, HardHat, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function WelcomePage() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background text-foreground overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 h-[480px] w-[720px] rounded-full bg-gradient-to-b from-white/[0.04] via-surface-container-high/20 to-transparent blur-3xl" />
        <div className="absolute bottom-4 right-1/4 h-[360px] w-[360px] rounded-full bg-white/[0.03] blur-3xl" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-white text-[#12131a] shadow-md">
            <HardHat aria-hidden="true" size={28} strokeWidth={2} />
          </div>
          <div className="flex flex-col leading-tight mt-4">
            <span className="block font-display font-bold tracking-tight text-[28px] text-foreground">
              Site<span className="text-white">Saathi</span>
            </span>
            <span className="block text-xs text-muted mt-1">
              Voice-first site memory, made clear.
            </span>
          </div>
        </div>

        <div className="w-full max-w-[540px] rounded-2xl border border-outline-variant/45 bg-surface p-8 sm:p-10 shadow-xl flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1 text-xs font-semibold text-foreground mb-4">
            <ShieldCheck aria-hidden="true" size={14} />
            Trusted Field Records
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight mb-4">
            Welcome to SiteSaathi
          </h1>
          <p className="text-base sm:text-lg text-muted leading-relaxed mb-8 max-w-[420px]">
            Your site. Your records. Your control. Capture voice updates,
            attach site evidence, and keep confirmed records distinct from
            unverified reports.
          </p>

          <Link
            href="/auth/login"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-white px-8 py-3.5 font-semibold text-base text-[#12131a] shadow-md transition-all hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
          >
            <span>Let&rsquo;s Start</span>
            <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </div>
      </div>
    </div>
  );
}
