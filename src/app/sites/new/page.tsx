import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CreateSiteForm } from "@/components/site-forms";
import { SiteShell } from "@/components/site-shell";
import {
  getAccessibleSites,
  getOrganizations,
} from "@/lib/site-data";

export default async function NewSitePage() {
  const [sites, organizations] = await Promise.all([
    getAccessibleSites(),
    getOrganizations(),
  ]);

  return (
    <SiteShell activeHref={null} authEnabled sites={sites}>
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
          href="/"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back to overview
        </Link>
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Workspace
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">
            Create a site
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Site access follows your organization membership. The site creator
            and creation time are recorded automatically.
          </p>
        </header>
        <section className="rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-7">
          <CreateSiteForm organizations={organizations} />
        </section>
      </div>
    </SiteShell>
  );
}
