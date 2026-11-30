import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Paperclip } from "lucide-react";
import { EvidenceLibrary } from "@/components/evidence-library";
import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { VoiceCandidateReview } from "@/components/voice-candidate-review";
import { formatEventTypeLabel } from "@/lib/evidence-meta";
import {
  getAccessibleSites,
  getEvidenceById,
  getSite,
  getSiteEvidence,
  getVoiceCandidate,
  isUuid,
} from "@/lib/site-data";

export default async function VoiceCandidatePage({
  params,
}: {
  params: Promise<{ siteId: string; candidateId: string }>;
}) {
  const { siteId, candidateId } = await params;
  if (!isUuid(siteId) || !isUuid(candidateId)) {
    notFound();
  }

  const [site, sites, candidate, siteEvidence] = await Promise.all([
    getSite(siteId),
    getAccessibleSites(),
    getVoiceCandidate(candidateId),
    getSiteEvidence(siteId, 20),
  ]);

  if (!site || !candidate || candidate.site_id !== siteId) {
    notFound();
  }

  const evidence = await getEvidenceById(candidate.evidence_id);
  if (!evidence) {
    notFound();
  }

  const linkedSiteEvidence = candidate.site_event_id
    ? siteEvidence.filter(
        (item) =>
          item.site_event_id === candidate.site_event_id &&
          item.id !== evidence.id,
      )
    : [];

  return (
    <SiteShell
      activeHref={null}
      activeSiteId={site.id}
      authEnabled
      sites={sites}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
          href={`/sites/${site.id}`}
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back to {site.name}
        </Link>

        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Human review
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">
              Review transcript
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Source audio, original transcript, and editable fields are kept
              together for {site.name}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">
              {formatEventTypeLabel(candidate.event_type)}
            </Badge>
            <StatusBadge status={candidate.review_status} />
          </div>
        </header>

        <section className="space-y-3 rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Paperclip aria-hidden="true" className="text-info" size={15} />
              Linked evidence · Source recording
            </h2>
            <Link
              className="text-xs font-semibold text-accent hover:underline"
              href={`/api/evidence/${evidence.id}?download=1`}
            >
              Download audio
            </Link>
          </div>
          <audio
            className="w-full"
            controls
            preload="metadata"
            src={`/api/evidence/${evidence.id}`}
          >
            Your browser does not support audio playback.
          </audio>
          <p className="text-xs text-muted">
            Private source · {evidence.file_name} ·{" "}
            {new Date(evidence.created_at).toLocaleString()}
          </p>
        </section>

        {candidate.review_status === "pending_review" ? (
          <section className="rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-7">
            <VoiceCandidateReview candidate={candidate} siteName={site.name} />
          </section>
        ) : (
          <section className="space-y-4 rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Candidate reviewed
              </h2>
              <StatusBadge
                animateChange={
                  candidate.review_status === "confirmed" ||
                  candidate.review_status === "disputed"
                }
                status={candidate.review_status}
              />
            </div>
            <p className="text-sm leading-6 text-muted">
              Reviewed{" "}
              {candidate.reviewed_at
                ? new Date(candidate.reviewed_at).toLocaleString()
                : "at an unknown time"}
              {candidate.review_note ? ` · ${candidate.review_note}` : ""}
            </p>
            {candidate.site_event_id && (
              <Link
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                href={`/sites/${site.id}#event-${candidate.site_event_id}`}
              >
                View saved update in timeline &rarr;
              </Link>
            )}
          </section>
        )}

        {linkedSiteEvidence.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Additional linked evidence
            </h2>
            <EvidenceLibrary
              compact
              evidence={linkedSiteEvidence}
              showFilters={false}
            />
          </section>
        )}
      </div>
    </SiteShell>
  );
}
