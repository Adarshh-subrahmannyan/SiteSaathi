import Link from "next/link";
import { FileImage, Plus } from "lucide-react";
import { EvidenceLibrary } from "@/components/evidence-library";
import { SiteShell } from "@/components/site-shell";
import {
  getAccessibleSites,
  getAllAccessibleEvidence,
} from "@/lib/site-data";

export default async function GlobalEvidencePage({
  searchParams,
}: {
  searchParams: Promise<{ siteId?: string }>;
}) {
  const { siteId: requestedSiteId } = await searchParams;
  const [sites, allEvidence] = await Promise.all([
    getAccessibleSites(),
    getAllAccessibleEvidence(),
  ]);

  const activeSite = sites.find((s) => s.id === requestedSiteId);
  const filteredEvidence = requestedSiteId
    ? allEvidence.filter((item) => item.site_id === requestedSiteId)
    : allEvidence;

  return (
    <SiteShell
      activeHref="/evidence"
      activeSiteId={activeSite?.id}
      authEnabled
      sites={sites}
    >
      <div className="space-y-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Workspace
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
              Evidence library
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Private photos, voice recordings, delivery slips, and documents
              restricted to authorized site members.
            </p>
          </div>
          {(activeSite ?? sites[0]) && (
            <Link
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] transition-colors hover:bg-primary-container motion-safe:active:scale-[0.97]"
              href={`/sites/${(activeSite ?? sites[0]).id}#evidence`}
            >
              <Plus aria-hidden="true" size={16} />
              Add evidence
            </Link>
          )}
        </header>

        {sites.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted">Filter site:</span>
            <Link
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                !requestedSiteId
                  ? "bg-white text-[#12131a]"
                  : "border border-outline-variant/45 bg-elevated text-muted hover:text-foreground"
              }`}
              href="/evidence"
            >
              All sites ({allEvidence.length})
            </Link>
            {sites.map((site) => {
              const count = allEvidence.filter(
                (e) => e.site_id === site.id,
              ).length;
              return (
                <Link
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    site.id === requestedSiteId
                      ? "bg-white text-[#12131a]"
                      : "border border-outline-variant/45 bg-elevated text-muted hover:text-foreground"
                  }`}
                  href={`/evidence?siteId=${site.id}`}
                  key={site.id}
                >
                  {site.name} ({count})
                </Link>
              );
            })}
          </div>
        )}

        {filteredEvidence.length === 0 ? (
          <section className="rounded-lg border border-outline-variant/45 bg-surface p-8 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-white/[0.06] text-muted">
              <FileImage aria-hidden="true" size={24} />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              No evidence files yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              Photos, audio recordings, delivery slips, and PDF documents
              uploaded from site pages will appear here.
            </p>
            {(activeSite ?? sites[0]) && (
              <Link
                className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md border border-outline-variant/65 px-4 text-sm font-semibold text-foreground hover:bg-surface-container-low"
                href={`/sites/${(activeSite ?? sites[0]).id}#evidence`}
              >
                Go to {(activeSite ?? sites[0]).name}
              </Link>
            )}
          </section>
        ) : (
          <EvidenceLibrary evidence={filteredEvidence} showSiteName />
        )}
      </div>
    </SiteShell>
  );
}
