import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CreateSiteUpdateForm } from "@/components/site-forms";
import { SiteShell } from "@/components/site-shell";
import {
  getAccessibleSites,
  getSite,
} from "@/lib/site-data";

export default async function NewSiteUpdatePage({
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
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
          href={`/sites/${site.id}`}
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back to {site.name}
        </Link>
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
            Manual daily update
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">
            {site.name}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Enter what was observed or reported. This record will be saved as
            reported until a site manager reviews it.
          </p>
        </header>
        <section className="rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-7">
          <CreateSiteUpdateForm site={site} />
        </section>
      </div>
    </SiteShell>
  );
}
