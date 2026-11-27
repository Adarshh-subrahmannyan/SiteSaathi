import {
  ArrowUpRight,
  ClipboardList,
  FileImage,
  MapPin,
  Mic,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { getSupabasePublicConfig } from "@/lib/env";

function EmptyPanel({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <section className="rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-white/[0.07] bg-elevated text-muted">
          <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <SiteShell authEnabled={getSupabasePublicConfig() !== null}>
      <div className="space-y-7 sm:space-y-9">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Overview
            </p>
            <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.035em] text-foreground sm:text-[30px]">
              Site overview
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              A clear record of what happened on site, with its source attached.
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-md border border-white/[0.07] bg-surface px-3 py-2 text-xs font-medium text-muted">
            <span className="size-1.5 rounded-full bg-warning" />
            Phase 1 foundation
          </div>
        </header>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.85fr)]">
          <div className="relative overflow-hidden rounded-lg border border-white/[0.08] bg-surface p-5 sm:p-8">
            <div className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full border border-accent/[0.08]" />
            <div className="pointer-events-none absolute -right-2 -top-10 size-44 rounded-full border border-accent/[0.08]" />
            <div className="relative max-w-2xl">
              <span className="flex size-10 items-center justify-center rounded-md border border-accent/20 bg-accent/[0.08] text-accent">
                <MapPin aria-hidden="true" size={19} strokeWidth={1.8} />
              </span>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.15em] text-muted">
                No site selected
              </p>
              <h2 className="mt-2 max-w-lg text-xl font-semibold tracking-[-0.025em] text-foreground sm:text-2xl">
                Your site records will live here
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
                Sign-in and site access are in place. Once a site is created,
                this space will show its updates and records your team is
                authorized to see.
              </p>
              <button
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] opacity-55"
                disabled
                title="Site setup will be available after authentication is configured."
                type="button"
              >
                <Mic aria-hidden="true" size={16} />
                Record site update
                <ArrowUpRight aria-hidden="true" className="ml-1" size={15} />
              </button>
              <p className="mt-3 text-xs text-muted">
                Recording becomes available after site workflow and capture are implemented.
              </p>
            </div>
          </div>

          <section className="rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck
                aria-hidden="true"
                className="text-info"
                size={17}
                strokeWidth={1.8}
              />
              <h2 className="text-sm font-semibold text-foreground">
                Built around trust
              </h2>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">
              AI suggestions will remain editable candidates. Nothing becomes
              confirmed until a person reviews it.
            </p>
            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <p className="text-xs font-medium text-muted">Current setup</p>
              <p className="mt-2 text-sm font-medium text-foreground">
                App shell only
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                Site creation and daily updates are next. No site data is shown
                until an authorized site exists.
              </p>
            </div>
          </section>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <EmptyPanel
            icon={ClipboardList}
            title="Recent updates"
            description="Site updates will appear here after a team member records and saves one."
          />
          <EmptyPanel
            icon={FileImage}
            title="Evidence library"
            description="Photos and documents will be linked to site records when evidence storage is added."
          />
        </div>
      </div>
    </SiteShell>
  );
}
