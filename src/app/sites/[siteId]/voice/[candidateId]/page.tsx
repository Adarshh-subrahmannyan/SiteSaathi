import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CircleCheck } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { VoiceCandidateReview } from "@/components/voice-candidate-review";
import {
  getAccessibleSites,
  getEvidenceById,
  getSite,
  getVoiceCandidate,
} from "@/lib/site-data";
import { getStatusLabel } from "@/lib/site-data";

export default async function VoiceCandidatePage({
  params,
}: {
  params: Promise<{ siteId: string; candidateId: string }>;
}) {
  const { siteId, candidateId } = await params;
  const [site, sites, candidate] = await Promise.all([
    getSite(siteId),
    getAccessibleSites(),
    getVoiceCandidate(candidateId),
  ]);

  if (!site || !candidate || candidate.site_id !== siteId) {
    notFound();
  }

  const evidence = await getEvidenceById(candidate.evidence_id);
  if (!evidence) {
    notFound();
  }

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
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Human review
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">
            Review voice candidate
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Source audio, original transcript, and extracted suggestions are
            kept together for {site.name}.
          </p>
        </header>

        <section className="space-y-3 rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-foreground">Original audio</h2>
          <audio
            className="w-full"
            controls
            preload="none"
            src={`/api/evidence/${evidence.id}`}
          >
            Your browser does not support audio playback.
          </audio>
          <p className="text-xs text-muted">
            Private source · {evidence.file_name} ·{" "}
            {new Date(evidence.created_at).toLocaleString()}
          </p>
          <Link
            className="text-xs font-semibold text-accent hover:underline"
            href={`/api/evidence/${evidence.id}?download=1`}
          >
            Download original audio
          </Link>
        </section>

        {candidate.review_status === "pending_review" ? (
          <section className="rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-7">
            <VoiceCandidateReview candidate={candidate} siteName={site.name} />
          </section>
        ) : (
          <section className="rounded-lg border border-accent/20 bg-accent/[0.05] p-5">
            <div className="flex items-start gap-3">
              <CircleCheck aria-hidden="true" className="mt-0.5 text-accent" size={18} />
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Candidate reviewed · {getStatusLabel(candidate.review_status)}
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Reviewed{" "}
                  {candidate.reviewed_at
                    ? new Date(candidate.reviewed_at).toLocaleString()
                    : "at an unknown time"}
                  {candidate.review_note
                    ? ` · ${candidate.review_note}`
                    : ""}
                </p>
                {candidate.site_event_id && (
                  <Link
                    className="mt-3 inline-block text-sm font-semibold text-accent hover:underline"
                    href={`/sites/${site.id}`}
                  >
                    View saved site update
                  </Link>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </SiteShell>
  );
}
