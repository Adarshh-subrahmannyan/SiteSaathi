import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileImage,
  MapPin,
  MessageCircleQuestion,
  Mic,
  Paperclip,
  Plus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatEventTypeLabel, getEvidenceCategoryLabel } from "@/lib/evidence-meta";
import { applyOnboardingSetup } from "@/lib/onboarding";
import {
  getAccessibleSites,
  getAllAccessibleEvidence,
  getCurrentUser,
  getPendingVoiceCandidates,
  getTimelineEvents,
} from "@/lib/site-data";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function EmptyPanel({
  icon: Icon,
  title,
  description,
  actionHref,
  actionLabel,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <section className="rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-white/[0.07] bg-elevated text-muted">
          <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <p className="mt-1.5 max-w-md text-sm leading-6 text-muted">
            {description}
          </p>
          {actionHref && actionLabel && (
            <Link
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
              href={actionHref}
            >
              {actionLabel}
              <ArrowUpRight aria-hidden="true" size={14} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ siteId?: string }>;
}) {
  const { siteId: requestedSiteId } = await searchParams;
  const user = await getCurrentUser();
  let sites = await getAccessibleSites();

  if (sites.length === 0) {
    const supabase = await createSupabaseServerClient();
    const onboarding = await applyOnboardingSetup(supabase, user);
    if (onboarding.siteId) {
      sites = await getAccessibleSites();
    }
  }

  const selectedSite =
    sites.find((s) => s.id === requestedSiteId) ?? sites[0] ?? null;

  const [recentEvents, pendingCandidates, recentEvidence] = await Promise.all([
    getTimelineEvents(selectedSite?.id, 12),
    getPendingVoiceCandidates(selectedSite?.id, 5),
    getAllAccessibleEvidence(8),
  ]);

  const siteEvidence = selectedSite
    ? recentEvidence.filter((item) => item.site_id === selectedSite.id).slice(0, 4)
    : recentEvidence.slice(0, 4);

  const todayIso = new Date().toISOString().slice(0, 10);
  const todaysEvents = recentEvents.filter(
    (ev) => ev.occurred_on === todayIso || ev.created_at.startsWith(todayIso),
  );
  const itemsAwaitingConfirmation = recentEvents.filter(
    (ev) => ev.status === "reported",
  );

  const captureHref = selectedSite
    ? `/sites/${selectedSite.id}/voice`
    : "/sites/new";
  const askHref = selectedSite ? `/sites/${selectedSite.id}/ask` : "/ask";

  return (
    <SiteShell
      activeHref="/"
      activeSiteId={selectedSite?.id}
      authEnabled
      sites={sites}
    >
      <div className="space-y-7 sm:space-y-8">
        {/* Header + site switcher / primary actions */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Home dashboard
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-[28px]">
              {selectedSite ? selectedSite.name : "Site workspace"}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-muted">
              Record site updates, review transcripts, and keep reported items
              distinct from confirmed records.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/[0.1] bg-elevated px-4 text-sm font-semibold text-foreground transition-colors hover:border-white/[0.2]"
              href="/sites/new"
            >
              <Plus aria-hidden="true" size={16} />
              New site
            </Link>
            <Link
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] transition-colors hover:bg-[#8de2c2] motion-safe:active:scale-[0.97]"
              href={captureHref}
            >
              <Mic aria-hidden="true" size={16} />
              {selectedSite ? "Record site update" : "Create first site"}
            </Link>
          </div>
        </header>

        {/* Site switcher strip when multiple sites exist */}
        {sites.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted">Active site:</span>
            {sites.map((site) => (
              <Link
                className={`min-h-9 inline-flex items-center rounded-md px-3 text-xs font-semibold transition-colors ${
                  site.id === selectedSite?.id
                    ? "bg-accent text-[#10231d]"
                    : "border border-white/[0.08] bg-surface text-muted hover:border-white/[0.16] hover:text-foreground"
                }`}
                href={`/?siteId=${site.id}`}
                key={site.id}
              >
                {site.name}
              </Link>
            ))}
          </div>
        )}

        {/* Top row: Prominent voice capture + Today's real summary */}
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
          <div className="rounded-lg border border-white/[0.08] bg-surface p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                  Voice-first capture
                </p>
                <h2 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-foreground sm:text-xl">
                  {selectedSite
                    ? `Record what happened at ${selectedSite.name}`
                    : "Start your first construction site"}
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
                  Speak naturally in English, Malayalam, or Hindi. Audio stays in
                  private evidence and produces an editable transcript for human
                  review.
                </p>
              </div>
              <span className="hidden size-11 shrink-0 items-center justify-center rounded-md border border-accent/25 bg-accent/[0.1] text-accent sm:flex">
                <Mic aria-hidden="true" size={20} />
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] transition-colors hover:bg-[#8de2c2] motion-safe:active:scale-[0.97]"
                href={captureHref}
              >
                <Mic aria-hidden="true" size={16} />
                {selectedSite ? "Record site update" : "Set up a site"}
              </Link>
              {selectedSite && (
                <>
                  <Link
                    className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/[0.1] bg-elevated px-4 text-sm font-semibold text-foreground transition-colors hover:border-white/[0.2]"
                    href={`/sites/${selectedSite.id}/updates/new`}
                  >
                    <Plus aria-hidden="true" size={16} />
                    Add daily update
                  </Link>
                  <Link
                    className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/[0.1] px-4 text-sm font-semibold text-muted transition-colors hover:border-white/[0.2] hover:text-foreground"
                    href={askHref}
                  >
                    <MessageCircleQuestion aria-hidden="true" size={16} />
                    Ask your site
                  </Link>
                </>
              )}
            </div>
          </div>

          <section className="rounded-lg border border-white/[0.08] bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays
                  aria-hidden="true"
                  className="text-info"
                  size={16}
                />
                <h2 className="text-sm font-semibold text-foreground">
                  Today&apos;s summary
                </h2>
              </div>
              <span className="text-xs text-muted">{todayIso}</span>
            </div>

            {todaysEvents.length === 0 ? (
              <p className="mt-4 text-sm leading-6 text-muted">
                No updates recorded today
                {selectedSite ? ` for ${selectedSite.name}` : ""}.
              </p>
            ) : (
              <dl className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-md border border-white/[0.06] bg-elevated p-3">
                  <dt className="text-[11px] text-muted">Updates</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                    {todaysEvents.length}
                  </dd>
                </div>
                <div className="rounded-md border border-white/[0.06] bg-elevated p-3">
                  <dt className="text-[11px] text-muted">Confirmed</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums text-accent">
                    {todaysEvents.filter((e) => e.status === "confirmed").length}
                  </dd>
                </div>
                <div className="rounded-md border border-white/[0.06] bg-elevated p-3">
                  <dt className="text-[11px] text-muted">Reported</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums text-info">
                    {todaysEvents.filter((e) => e.status === "reported").length}
                  </dd>
                </div>
              </dl>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs text-muted">
              <span>
                {sites.length} {sites.length === 1 ? "site" : "sites"} accessible
              </span>
              {selectedSite && (
                <Link
                  className="font-semibold text-accent hover:underline"
                  href={`/sites/${selectedSite.id}`}
                >
                  Open full site &rarr;
                </Link>
              )}
            </div>
          </section>
        </section>

        {/* Items awaiting confirmation */}
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Items awaiting confirmation
              </h2>
              <p className="mt-1 text-sm text-muted">
                Voice transcripts waiting for review and reported updates not yet
                confirmed.
              </p>
            </div>
          </div>

          {pendingCandidates.length === 0 &&
          itemsAwaitingConfirmation.length === 0 ? (
            <EmptyPanel
              icon={CheckCircle2}
              title="Nothing waiting for review"
              description="New voice recordings and unconfirmed daily updates will appear here until reviewed."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {pendingCandidates.map((candidate) => (
                <Link
                  className="flex flex-col justify-between rounded-lg border border-warning/25 bg-surface p-4 transition-colors hover:border-warning/50 hover:bg-elevated"
                  href={`/sites/${candidate.site_id}/voice/${candidate.id}`}
                  key={candidate.id}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      {candidate.siteName} · {formatEventTypeLabel(candidate.event_type)}
                    </span>
                    <StatusBadge status="pending_review" />
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-sm font-medium text-foreground">
                    {candidate.transcript}
                  </p>
                  <p className="mt-3 text-xs font-semibold text-warning">
                    Review transcript &rarr;
                  </p>
                </Link>
              ))}

              {itemsAwaitingConfirmation.slice(0, 4).map((event) => (
                <Link
                  className="flex flex-col justify-between rounded-lg border border-white/[0.08] bg-surface p-4 transition-colors hover:border-info/40 hover:bg-elevated"
                  href={`/sites/${event.site_id}#event-${event.id}`}
                  key={event.id}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      {event.siteName} · {formatEventTypeLabel(event.event_type)}
                    </span>
                    <StatusBadge status={event.status} />
                  </div>
                  <h3 className="mt-2.5 truncate text-sm font-semibold text-foreground">
                    {event.title}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs text-muted">
                    {event.details}
                  </p>
                  <p className="mt-3 flex items-center gap-1 text-xs text-info">
                    <Clock aria-hidden="true" size={12} />
                    Needs confirmation
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Recent timeline updates + Recent evidence uploads */}
        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Recent timeline updates
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Latest site records with category and trust status separated.
                </p>
              </div>
              <Link
                className="text-sm font-medium text-accent hover:underline"
                href="/timeline"
              >
                View timeline
              </Link>
            </div>

            {recentEvents.length === 0 ? (
              <EmptyPanel
                actionHref={selectedSite ? `/sites/${selectedSite.id}/updates/new` : "/sites/new"}
                actionLabel={selectedSite ? "Add daily update" : "Create a site"}
                description="No site updates recorded yet."
                icon={ClipboardList}
                title="No timeline updates"
              />
            ) : (
              <div className="space-y-3">
                {recentEvents.slice(0, 5).map((event) => (
                  <Link
                    className="block rounded-lg border border-white/[0.07] bg-surface p-4 transition-colors hover:border-white/[0.16] sm:p-5"
                    href={`/sites/${event.site_id}#event-${event.id}`}
                    key={event.id}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-muted">
                          {event.siteName}
                        </span>
                        <Badge variant="outline">
                          {formatEventTypeLabel(event.event_type)}
                        </Badge>
                      </div>
                      <StatusBadge status={event.status} />
                    </div>
                    <h3 className="mt-2.5 text-sm font-semibold text-foreground">
                      {event.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">
                      {event.details}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      <span>
                        Work date{" "}
                        {event.occurred_on
                          ? new Date(
                              `${event.occurred_on}T12:00:00`,
                            ).toLocaleDateString()
                          : "not stated"}
                      </span>
                      <span>By {event.authorName}</span>
                      {event.evidence.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-info">
                          <Paperclip aria-hidden="true" size={12} />
                          {event.evidence.length}{" "}
                          {event.evidence.length === 1 ? "file" : "files"}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Recent evidence uploads
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Photos, audio notes, PDFs, and delivery slips.
                </p>
              </div>
              <Link
                className="text-sm font-medium text-accent hover:underline"
                href={
                  selectedSite
                    ? `/evidence?siteId=${selectedSite.id}`
                    : "/evidence"
                }
              >
                Open library
              </Link>
            </div>

            {siteEvidence.length === 0 ? (
              <EmptyPanel
                actionHref={selectedSite ? `/sites/${selectedSite.id}#evidence` : undefined}
                actionLabel={selectedSite ? "Upload evidence" : undefined}
                description="Photos, audio recordings, delivery slips, and documents uploaded for your sites will appear here."
                icon={FileImage}
                title="No evidence uploaded yet"
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                {siteEvidence.map((item) => {
                  const isImage = item.mime_type.startsWith("image/");
                  return (
                    <Link
                      className="flex items-center gap-3.5 rounded-lg border border-white/[0.07] bg-surface p-3 transition-colors hover:border-white/[0.16]"
                      href={`/evidence?siteId=${item.site_id}`}
                      key={item.id}
                    >
                      {isImage ? (
                        <Image
                          alt={`Evidence thumbnail: ${item.file_name}`}
                          className="size-14 shrink-0 rounded-md bg-[#111b23] object-cover"
                          height={56}
                          src={item.signedUrl}
                          unoptimized
                          width={56}
                        />
                      ) : (
                        <span className="flex size-14 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-[#111b23] text-info">
                          {item.category === "audio" ? (
                            <Mic aria-hidden="true" size={18} />
                          ) : (
                            <FileImage aria-hidden="true" size={18} />
                          )}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="default">
                            {getEvidenceCategoryLabel(item.category)}
                          </Badge>
                          <span className="truncate text-[11px] text-muted">
                            {item.siteName}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-medium text-foreground">
                          {item.file_name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {item.uploaderName} ·{" "}
                          {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Sites strip if only 1 or 0 sites to keep creation clear */}
        {sites.length === 0 && (
          <EmptyPanel
            actionHref="/sites/new"
            actionLabel="Create your first site"
            description="Create a site to start recording updates, attaching evidence, and querying site history."
            icon={MapPin}
            title="Your site list is empty"
          />
        )}
      </div>
    </SiteShell>
  );
}
