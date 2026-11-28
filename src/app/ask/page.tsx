import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import { AskYourSite } from "@/components/ask-your-site";
import { SiteShell } from "@/components/site-shell";
import {
  getAccessibleSites,
  getCurrentUser,
  getSuggestedSiteQuestions,
} from "@/lib/site-data";

export default async function GlobalAskPage({
  searchParams,
}: {
  searchParams: Promise<{ siteId?: string }>;
}) {
  const { siteId: requestedSiteId } = await searchParams;
  const [sites] = await Promise.all([
    getAccessibleSites(),
    getCurrentUser(),
  ]);

  if (sites.length === 0) {
    return (
      <SiteShell activeHref="/ask" authEnabled sites={[]}>
        <div className="space-y-7">
          <header>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Site Memory
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
              Ask Your Site
            </h1>
            <p className="mt-2 text-sm text-muted">
              Grounded question answering across your construction site records.
            </p>
          </header>

          <section className="rounded-lg border border-outline-variant/45 bg-surface p-8 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-white/[0.06] text-muted">
              <Building2 size={24} />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">
              No sites yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              Create a construction site to start recording daily updates and querying
              site history.
            </p>
            <Link
              className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] hover:bg-primary-container"
              href="/sites/new"
            >
              <Plus size={16} />
              Create a site
            </Link>
          </section>
        </div>
      </SiteShell>
    );
  }

  const selectedSite =
    sites.find((s) => s.id === requestedSiteId) ?? sites[0];

  const suggestedQuestions = await getSuggestedSiteQuestions(selectedSite.id);

  return (
    <SiteShell
      activeHref="/ask"
      activeSiteId={selectedSite.id}
      authEnabled
      sites={sites}
    >
      <div className="space-y-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Site Memory
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
              Ask Your Site
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Ask questions about materials, worker attendance, work progress, and
              past site decisions.
            </p>
          </div>

          {sites.length > 1 && (
            <div className="flex items-center gap-2">
              <label
                className="text-xs font-medium text-muted"
                htmlFor="site-select"
              >
                Selected site:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {sites.map((site) => (
                  <Link
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${site.id === selectedSite.id ? "bg-white text-[#12131a]" : "border border-outline-variant/45 bg-elevated text-muted hover:text-foreground"}`}
                    href={`/ask?siteId=${site.id}`}
                    key={site.id}
                  >
                    {site.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </header>

        <AskYourSite
          siteId={selectedSite.id}
          siteName={selectedSite.name}
          suggestedQuestions={suggestedQuestions}
        />
      </div>
    </SiteShell>
  );
}
