import Link from "next/link";
import { SiteTimeline } from "@/components/site-timeline";
import { SiteShell } from "@/components/site-shell";
import {
  getAccessibleSites,
  getCurrentUser,
  getTimelineEvents,
} from "@/lib/site-data";

export default async function TimelinePage() {
  const [sites, events, user] = await Promise.all([
    getAccessibleSites(),
    getTimelineEvents(),
    getCurrentUser(),
  ]);

  return (
    <SiteShell activeHref="/timeline" authEnabled sites={sites}>
      <div className="space-y-7">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Workspace
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
              Update timeline
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Updates from sites available to your account, ordered by work date.
            </p>
          </div>
          {sites[0] && (
            <Link
              className="inline-flex min-h-11 w-fit items-center justify-center rounded-md border border-outline-variant/65 px-4 text-sm font-semibold text-foreground hover:bg-surface-container-low"
              href={`/sites/${sites[0].id}`}
            >
              Open a site
            </Link>
          )}
        </header>
        <SiteTimeline
          currentUserId={user.id}
          events={events}
          showSiteName
        />
      </div>
    </SiteShell>
  );
}
