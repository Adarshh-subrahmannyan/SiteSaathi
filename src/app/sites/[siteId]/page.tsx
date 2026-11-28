import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircleQuestion, Mic, Plus } from "lucide-react";
import { CaptureTrigger } from "@/components/capture-trigger";
import { EvidenceLibrary } from "@/components/evidence-library";
import { EvidenceUploader } from "@/components/evidence-uploader";
import { SiteInvitePanel } from "@/components/site-invite-panel";
import { SiteShell } from "@/components/site-shell";
import { SiteTimeline } from "@/components/site-timeline";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { formatEventTypeLabel } from "@/lib/evidence-meta";
import {
  canManageSite,
  getAccessibleSites,
  getCurrentUser,
  getPendingVoiceCandidates,
  getSite,
  getSiteEvidence,
  getSiteInvites,
  getTimelineEvents,
} from "@/lib/site-data";

export default async function SitePage({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<{ reviewed?: string; event?: string }>;
}) {
  const [{ siteId }, { event: highlightedEventId }] = await Promise.all([
    params,
    searchParams,
  ]);
  const [site, sites, events, user, canManage, evidence, candidates] =
    await Promise.all([
      getSite(siteId),
      getAccessibleSites(),
      getTimelineEvents(siteId),
      getCurrentUser(),
      canManageSite(siteId),
      getSiteEvidence(siteId),
      getPendingVoiceCandidates(siteId),
    ]);

  if (!site) {
    notFound();
  }

  const inviteData = canManage
    ? await getSiteInvites(site.id)
    : { supported: false, invites: [] };

  return (
    <SiteShell
      activeHref="/timeline"
      activeSiteId={site.id}
      authEnabled
      sites={sites}
    >
      <div className="space-y-7">
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
          href="/"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Home overview
        </Link>

        <header className="rounded-xl border border-outline-variant/45 bg-surface p-5 sm:p-6 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Site timeline
            </p>
            <h1 className="mt-1.5 break-words font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {site.name}
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Created {new Date(site.created_at).toLocaleDateString()}
              {" · "}Creator{" "}
              {site.created_by === user.id ? "you" : "organization member"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-low px-4 text-sm font-semibold text-foreground transition-colors hover:bg-surface-container"
              href={`/sites/${site.id}/ask`}
            >
              <MessageCircleQuestion aria-hidden="true" size={16} />
              Ask your site
            </Link>
            <Link
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-low px-4 text-sm font-semibold text-foreground transition-colors hover:bg-surface-container"
              href={`/sites/${site.id}/updates/new`}
            >
              <Plus aria-hidden="true" size={16} />
              Add daily update
            </Link>
            <CaptureTrigger
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-[#12131a] shadow-sm transition-all hover:bg-primary-container motion-safe:active:scale-[0.98]"
              siteId={site.id}
              siteName={site.name}
            >
              <Mic aria-hidden="true" size={16} />
              I have permission — start recording
            </CaptureTrigger>
          </div>
        </header>

        {candidates.length > 0 && (
          <section className="space-y-3 rounded-xl border border-outline-variant/60 bg-surface-container-low p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Voice updates awaiting review ({candidates.length})
              </h2>
              <StatusBadge status="pending_review" />
            </div>
            <ul className="space-y-2">
              {candidates.map((candidate) => (
                <li key={candidate.id}>
                  <Link
                    className="inline-flex flex-wrap items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    href={`/sites/${site.id}/voice/${candidate.id}`}
                  >
                    <Badge variant="outline">
                      {formatEventTypeLabel(candidate.event_type)}
                    </Badge>
                    <span>
                      Review transcript ·{" "}
                      {new Date(candidate.created_at).toLocaleString()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Site updates
              </h2>
              <p className="mt-1 text-sm text-muted">
                New entries start as reported; status changes are preserved in
                history.
              </p>
            </div>
            <span className="text-xs text-muted">
              {events.length} {events.length === 1 ? "update" : "updates"}
            </span>
          </div>
          <SiteTimeline
            canManage={canManage}
            currentUserId={user.id}
            events={events}
            highlightedEventId={highlightedEventId}
          />
        </section>

        <section className="grid gap-4 xl:grid-cols-2" id="evidence">
          <div className="space-y-4 rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Add evidence
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Upload a site photo, delivery slip, or PDF and optionally link
                it to an update.
              </p>
            </div>
            <EvidenceUploader events={events} siteId={site.id} />
          </div>
          <div className="space-y-4 rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Site evidence library
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Recent photos, recordings, and slips for this site.
                </p>
              </div>
              <Link
                className="text-xs font-semibold text-accent hover:underline"
                href={`/evidence?siteId=${site.id}`}
              >
                Full view &rarr;
              </Link>
            </div>
            <EvidenceLibrary compact evidence={evidence} />
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
