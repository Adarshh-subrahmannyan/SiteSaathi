import {
  ArrowUpRight,
  ClipboardList,
  FileImage,
  MapPin,
  Plus,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import {
  getAccessibleSites,
  getStatusLabel,
  getTimelineEvents,
} from "@/lib/site-data";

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

export default async function Home() {
  const [sites, recentEvents] = await Promise.all([
    getAccessibleSites(),
    getTimelineEvents(undefined, 5),
  ]);

  return (
    <SiteShell authEnabled sites={sites}>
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
          <Link
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] transition-colors hover:bg-[#8de2c2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            href="/sites/new"
          >
            <Plus aria-hidden="true" size={16} />
            Create a site
          </Link>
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
                {sites.length === 0
                  ? "Ready for your first site"
                  : `${sites.length} ${sites.length === 1 ? "site" : "sites"} in your workspace`}
              </p>
              <h2 className="mt-2 max-w-lg text-xl font-semibold tracking-[-0.025em] text-foreground sm:text-2xl">
                {sites.length === 0
                  ? "Start a trusted site record"
                  : "Keep every site update in view"}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
                Create a site, capture daily progress, and keep reported
                information distinct from updates your team has reviewed.
              </p>
              <Link
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-md border border-white/[0.1] px-4 text-sm font-semibold text-foreground transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                href={sites[0] ? `/sites/${sites[0].id}` : "/sites/new"}
              >
                {sites[0] ? "Open site timeline" : "Set up your first site"}
                <ArrowUpRight aria-hidden="true" className="ml-1" size={15} />
              </Link>
              <p className="mt-3 text-xs text-muted">
                Voice capture will be added in a later phase.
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
              Updates start as reported. A site manager can document, confirm,
              or dispute them with a recorded note.
            </p>
            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <p className="text-xs font-medium text-muted">Current setup</p>
              <p className="mt-2 text-sm font-medium text-foreground">
                {sites.length === 0 ? "No sites yet" : "Access-controlled"}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                Site records are loaded through your authenticated session and
                database access policies.
              </p>
            </div>
          </section>
        </section>

        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">Your sites</h2>
              <p className="mt-1 text-sm text-muted">
                Only sites available to your account are listed.
              </p>
            </div>
            {sites.length > 0 && (
              <Link
                className="text-sm font-medium text-accent hover:underline"
                href="/timeline"
              >
                View all updates
              </Link>
            )}
          </div>
          {sites.length === 0 ? (
            <EmptyPanel
              icon={MapPin}
              title="Your site list is empty"
              description="Create a site to start a timeline. Your updates will be isolated by site membership."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {sites.map((site) => (
                <Link
                  className="rounded-lg border border-white/[0.07] bg-surface p-5 transition-colors hover:border-accent/30 hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  href={`/sites/${site.id}`}
                  key={site.id}
                >
                  <p className="text-xs font-medium text-muted">Site</p>
                  <h3 className="mt-2 truncate text-base font-semibold text-foreground">
                    {site.name}
                  </h3>
                  <p className="mt-3 text-xs text-muted">
                    Created{" "}
                    {new Date(site.created_at).toLocaleDateString()}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Recent updates
            </h2>
            <p className="mt-1 text-sm text-muted">
              The latest reported and reviewed activity.
            </p>
          </div>
          {recentEvents.length === 0 ? (
            <EmptyPanel
              icon={ClipboardList}
              title="No updates recorded"
              description="Add a manual daily update from a site timeline to begin a persisted record."
            />
          ) : (
            <div className="space-y-3">
              {recentEvents.map((event) => (
                <Link
                  className="block rounded-lg border border-white/[0.07] bg-surface p-4 transition-colors hover:border-white/[0.14] sm:p-5"
                  href={`/sites/${event.site_id}`}
                  key={event.id}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      {event.siteName}
                    </span>
                    <span className="rounded-full border border-white/[0.1] px-2.5 py-1 text-[11px] font-medium text-accent">
                      {getStatusLabel(event.status)}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-foreground">
                    {event.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">
                    {event.details}
                  </p>
                  <p className="mt-3 text-xs text-muted">
                    Work date{" "}
                    {event.occurred_on
                      ? new Date(`${event.occurred_on}T12:00:00`).toLocaleDateString()
                      : "not stated"}
                    {" · "}Recorded{" "}
                    {new Date(event.created_at).toLocaleString()}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <EmptyPanel
            icon={FileImage}
            title="Evidence library"
            description="Photos and documents will be linked to site records when evidence storage is added."
          />
          <EmptyPanel
            icon={ShieldCheck}
            title="Voice capture"
            description="AI extraction is not part of this phase. Manual updates remain explicitly reported until reviewed."
          />
        </section>
      </div>
    </SiteShell>
  );
}
