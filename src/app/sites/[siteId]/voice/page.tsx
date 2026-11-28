import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { VoiceRecorder } from "@/components/voice-recorder";
import { getAccessibleSites, getSite } from "@/lib/site-data";

export default async function VoiceCapturePage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const { siteId } = await params;
  const [site, sites] = await Promise.all([
    getSite(siteId),
    getAccessibleSites(),
  ]);
  if (!site) {
    notFound();
  }

  return (
    <SiteShell
      activeHref="/capture"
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

        <header className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Voice capture
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">
              Record at {site.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              A recording is processed into a candidate transcript and editable
              fields. Nothing becomes a confirmed record until a person reviews
              and confirms it.
            </p>
          </div>

          {sites.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-muted">
                Recording for site:
              </span>
              {sites.map((s) => (
                <Link
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    s.id === site.id
                      ? "bg-white text-[#12131a]"
                      : "border border-outline-variant/45 bg-surface text-muted hover:text-foreground"
                  }`}
                  href={`/sites/${s.id}/voice`}
                  key={s.id}
                >
                  {s.name}
                </Link>
              ))}
            </div>
          )}
        </header>

        <VoiceRecorder siteId={site.id} siteName={site.name} />
      </div>
    </SiteShell>
  );
}
