import Link from "next/link";
import Image from "next/image";
import { FileImage, Plus, ExternalLink, Download } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import {
  getAccessibleSites,
  getAllAccessibleEvidence,
  getCurrentUser,
} from "@/lib/site-data";

function formatBytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function GlobalEvidencePage({
  searchParams,
}: {
  searchParams: Promise<{ siteId?: string }>;
}) {
  const { siteId: requestedSiteId } = await searchParams;
  const [sites, allEvidence] = await Promise.all([
    getAccessibleSites(),
    getAllAccessibleEvidence(),
    getCurrentUser(),
  ]);

  const filteredEvidence = requestedSiteId
    ? allEvidence.filter((item) => item.site_id === requestedSiteId)
    : allEvidence;

  return (
    <SiteShell activeHref="/evidence" authEnabled sites={sites}>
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
              Private photos, delivery slips, and documents attached to your sites.
            </p>
          </div>
          {sites[0] && (
            <Link
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] hover:bg-[#8de2c2]"
              href={`/sites/${sites[0].id}#evidence`}
            >
              <Plus size={16} />
              Add evidence
            </Link>
          )}
        </header>

        {/* Site Filter Pills */}
        {sites.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted">Filter site:</span>
            <Link
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${!requestedSiteId ? "bg-accent text-[#10231d]" : "border border-white/[0.08] bg-elevated text-muted hover:text-foreground"}`}
              href="/evidence"
            >
              All sites ({allEvidence.length})
            </Link>
            {sites.map((site) => {
              const count = allEvidence.filter((e) => e.site_id === site.id).length;
              return (
                <Link
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${site.id === requestedSiteId ? "bg-accent text-[#10231d]" : "border border-white/[0.08] bg-elevated text-muted hover:text-foreground"}`}
                  href={`/evidence?siteId=${site.id}`}
                  key={site.id}
                >
                  {site.name} ({count})
                </Link>
              );
            })}
          </div>
        )}

        {/* Evidence Grid */}
        {filteredEvidence.length === 0 ? (
          <section className="rounded-lg border border-white/[0.07] bg-surface p-8 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-white/[0.06] text-muted">
              <FileImage size={24} />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              No evidence files yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              Photos and PDF documents uploaded from site updates or the evidence
              library will appear here.
            </p>
            {sites[0] && (
              <Link
                className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md border border-white/[0.1] px-4 text-sm font-semibold text-foreground hover:bg-white/[0.05]"
                href={`/sites/${sites[0].id}`}
              >
                Go to {sites[0].name}
              </Link>
            )}
          </section>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredEvidence.map((item) => {
              const isImage = item.mime_type.startsWith("image/");
              const previewUrl = `/api/evidence/${item.id}`;
              const downloadUrl = `/api/evidence/${item.id}?download=1`;

              return (
                <li
                  className="overflow-hidden rounded-lg border border-white/[0.08] bg-surface"
                  key={item.id}
                >
                  {isImage ? (
                    <Link
                      aria-label={`Preview ${item.file_name}`}
                      className="block bg-[#111b23]"
                      href={previewUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <Image
                        alt={`Site evidence: ${item.file_name}`}
                        className="h-44 w-full object-cover"
                        height={176}
                        src={item.signedUrl}
                        unoptimized
                        width={320}
                      />
                    </Link>
                  ) : (
                    <div className="flex h-44 items-center justify-center bg-[#111b23] px-4 text-center text-sm font-medium text-muted">
                      {item.mime_type === "application/pdf"
                        ? "PDF document"
                        : item.mime_type}
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[11px] font-medium text-accent">
                          {item.siteName}
                        </span>
                        <p className="mt-2 truncate text-sm font-semibold text-foreground">
                          {item.file_name}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {formatBytes(item.size_bytes)} ·{" "}
                          {new Date(item.created_at).toLocaleDateString()}
                        </p>
                        {item.site_event_id && (
                          <Link
                            className="mt-1.5 inline-block text-xs text-accent hover:underline"
                            href={`/sites/${item.site_id}#event-${item.site_event_id}`}
                          >
                            Linked to site update &rarr;
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-3 text-xs">
                      <Link
                        className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                        href={previewUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <ExternalLink size={12} />
                        Preview
                      </Link>
                      <Link
                        className="inline-flex items-center gap-1 font-semibold text-muted hover:text-foreground hover:underline"
                        href={downloadUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <Download size={12} />
                        Download
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </SiteShell>
  );
}
