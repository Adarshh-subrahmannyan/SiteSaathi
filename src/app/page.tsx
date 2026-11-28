import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getAccessibleSites,
  getAllAccessibleEvidence,
  getCurrentUser,
  getPendingVoiceCandidates,
  getTimelineEvents,
} from "@/lib/site-data";
import { applyOnboardingSetup } from "@/lib/onboarding";
import HomeClient from "@/components/home-client";
import { SiteShell } from "@/components/site-shell";
import type { Site } from "@/lib/site-data";
import type { EvidenceListItem } from "@/lib/evidence-meta";
import type { TimelineEvent } from "@/lib/site-data";
import type { WorkspaceVoiceCandidate } from "@/lib/site-data";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ siteId?: string }>;
}) {
  const { siteId: requestedSiteId } = await searchParams;
  const user = await getCurrentUser();
  let sites = await getAccessibleSites();

  if (sites.length === 0) {
    const supabase = await createSupabaseServerClient();
    const onboarding = await applyOnboardingSetup(supabase, user);
    if (onboarding.siteId) {
      sites = await getAccessibleSites();
    }
  }

  const selectedSite =
    sites.find((s) => s.id === requestedSiteId) ?? sites[0] ?? null;

  const [recentEvents, pendingCandidates, recentEvidence] = await Promise.all([
    getTimelineEvents(selectedSite?.id, 12),
    getPendingVoiceCandidates(selectedSite?.id, 5),
    getAllAccessibleEvidence(8),
  ]);

  const siteEvidence = selectedSite
    ? recentEvidence
        .filter((item) => item.site_id === selectedSite.id)
        .slice(0, 4)
    : recentEvidence.slice(0, 4);

  const todayIso = new Date().toISOString().slice(0, 10);
  const todaysEvents = recentEvents.filter(
    (ev) => ev.occurred_on === todayIso || ev.created_at.startsWith(todayIso),
  );
  const itemsAwaitingConfirmation = recentEvents.filter(
    (ev) => ev.status === "reported",
  );

  const captureHref = selectedSite
    ? `/sites/${selectedSite.id}/voice`
    : "/sites/new";
  const askHref = selectedSite ? `/sites/${selectedSite.id}/ask` : "/ask";

  return (
    <SiteShell
      activeHref="/"
      activeSiteId={selectedSite?.id}
      authEnabled
      sites={sites}
    >
      <HomeClient
        selectedSite={selectedSite}
        sites={sites}
        recentEvents={recentEvents}
        pendingCandidates={pendingCandidates}
        recentEvidence={recentEvidence}
        todayIso={todayIso}
        todaysEvents={todaysEvents}
        itemsAwaitingConfirmation={itemsAwaitingConfirmation}
        siteEvidence={siteEvidence}
        captureHref={captureHref}
        askHref={askHref}
      />
    </SiteShell>
  );
}
