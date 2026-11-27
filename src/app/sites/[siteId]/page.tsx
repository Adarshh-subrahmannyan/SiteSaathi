import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircleQuestion, Mic, Plus } from "lucide-react";
import { EvidenceLibrary } from "@/components/evidence-library";
import { EvidenceUploader } from "@/components/evidence-uploader";
import { SiteTimeline } from "@/components/site-timeline";
import { SiteShell } from "@/components/site-shell";
import {
  canManageSite,
  getAccessibleSites,
  getCurrentUser,
  getPendingVoiceCandidates,
  getSite,
  getSiteEvidence,
  getTimelineEvents,
} from "@/lib/site-data";

export default async function SitePage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const { siteId } = await params;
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

  return (
    <SiteShell
      activeHref={null}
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
          All sites
        </Link>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Site timeline
            </p>
            <h1 className="mt-2 break-words text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
              {site.name}
            </h1>
            <p className="mt-2 text-sm text-muted">
              Created {new Date(site.created_at).toLocaleString()}
              {" · "}Creator{" "}
              {site.created_by === user.id ? "you" : "organization member"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md border border-white/[0.1] px-4 text-sm font-semibold text-foreground hover:bg-white/[0.05]"
              href={`/sites/${site.id}/ask`}
            >
              <MessageCircleQuestion aria-hidden="true" size={16} />
              Ask your site
            </Link>
            <Link
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md border border-white/[0.1] px-4 text-sm font-semibold text-foreground hover:bg-white/[0.05]"
              href={`/sites/${site.id}/voice`}
            >
              <Mic aria-hidden="true" size={16} />
              Record voice update
            </Link>
            <Link
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] transition-colors hover:bg-[#8de2c2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              href={`/sites/${site.id}/updates/new`}
            >
              <Plus aria-hidden="true" size={16} />
              Add daily update
            </Link>
          </div>
        </header>

        {candidates.length > 0 && (
          <section className="rounded-lg border border-warning/20 bg-warning/[0.05] p-5">
            <h2 className="text-sm font-semibold text-warning">
              Voice updates awaiting review
            </h2>
            <ul className="mt-3 space-y-2">
              {candidates.map((candidate) => (
                <li key={candidate.id}>
                  <Link
                    className="text-sm font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
                    href={`/sites/${site.id}/voice/${candidate.id}`}
                  >
                    {candidate.event_type.replaceAll("_", " ")} ·{" "}
                    {new Date(candidate.created_at).toLocaleString()}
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
                New entries start as reported; status changes are kept in the history.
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
          />
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <div className="space-y-4 rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Add evidence
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Upload a site photo or document and optionally link it to an
                update.
              </p>
            </div>
            <EvidenceUploader events={events} siteId={site.id} />
          </div>
          <div className="space-y-4 rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Private evidence library
              </h2>
              <p className="mt-1 text-sm text-muted">
                Up to 50 most recent files for this site.
              </p>
            </div>
            <EvidenceLibrary evidence={evidence} />
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
