import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { VoiceRecorder } from "@/components/voice-recorder";
import {
  getAccessibleSites,
  getSite,
} from "@/lib/site-data";
import { notFound } from "next/navigation";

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
            Voice update
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">
            Record at {site.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            A recording is processed into a candidate transcript and editable
            fields. It is not saved as a confirmed site fact until a person
            reviews and confirms it.
          </p>
        </header>
        <VoiceRecorder siteId={site.id} />
      </div>
    </SiteShell>
  );
}
