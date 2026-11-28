import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Mic } from "lucide-react";
import { AskYourSite } from "@/components/ask-your-site";
import { CaptureTrigger } from "@/components/capture-trigger";
import { SiteShell } from "@/components/site-shell";
import {
  getAccessibleSites,
  getCurrentUser,
  getSite,
  getSuggestedSiteQuestions,
} from "@/lib/site-data";

export default async function SiteAskPage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const { siteId } = await params;
  const [site, sites, suggestedQuestions] = await Promise.all([
    getSite(siteId),
    getAccessibleSites(),
    getSuggestedSiteQuestions(siteId),
    getCurrentUser(),
  ]);

  if (!site) {
    notFound();
  }

  return (
    <SiteShell
      activeHref="/ask"
      activeSiteId={site.id}
      authEnabled
      sites={sites}
    >
      <div className="space-y-7">
        <div className="flex items-center justify-between">
          <Link
            className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
            href={`/sites/${site.id}`}
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Back to site timeline
          </Link>
          <div className="flex items-center gap-2">
            <CaptureTrigger
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-outline-variant/65 px-3 text-xs font-semibold text-foreground hover:bg-surface-container-low"
              siteId={site.id}
              siteName={site.name}
            >
              <Mic size={14} />
              I have permission — record
            </CaptureTrigger>
            <Link
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-outline-variant/65 px-3 text-xs font-semibold text-foreground hover:bg-surface-container-low"
              href={`/sites/${site.id}`}
            >
              <CalendarDays size={14} />
              Timeline
            </Link>
          </div>
        </div>

        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Site Memory
          </p>
          <h1 className="mt-2 break-words text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
            Ask Your Site · {site.name}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Query past deliveries, worker counts, progress, and site decisions.
            Answers are verified against existing timeline entries and evidence.
          </p>
        </header>

        <AskYourSite
          siteId={site.id}
          siteName={site.name}
          suggestedQuestions={suggestedQuestions}
        />
      </div>
    </SiteShell>
  );
}
