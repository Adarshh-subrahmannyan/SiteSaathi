import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Database,
  SiteEventStatus,
} from "@/lib/supabase/database.types";
import {
  EVIDENCE_BUCKET,
  isEvidenceMimeType,
  type StoredEvidence,
} from "@/lib/evidence";

export type Site = Database["public"]["Tables"]["sites"]["Row"];
export type SiteEvent = Database["public"]["Tables"]["site_events"]["Row"];
export type EventStatusHistory =
  Database["public"]["Tables"]["event_status_history"]["Row"];
export type Organization =
  Database["public"]["Tables"]["organizations"]["Row"];
export type VoiceCandidate =
  Database["public"]["Tables"]["voice_candidates"]["Row"];

export type TimelineEvent = SiteEvent & {
  siteName: string;
  history: EventStatusHistory[];
};

async function getSiteNames(siteIds: string[]): Promise<Map<string, string>> {
  if (siteIds.length === 0) {
    return new Map();
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("sites")
    .select("id, name")
    .in("id", siteIds);

  if (error) {
    throw new Error(`Unable to load site names: ${error.message}`);
  }

  return new Map(data.map((site) => [site.id, site.name]));
}

export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    throw new Error(`Unable to verify the current user: ${error.message}`);
  }

  if (!data.user) {
    throw new Error("An authenticated user is required.");
  }

  return data.user;
}

export async function getAccessibleSites(): Promise<Site[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("sites")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load sites: ${error.message}`);
  }

  return data;
}

export async function getOrganizations(): Promise<Organization[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Unable to load organizations: ${error.message}`);
  }

  return data;
}

export async function getSite(siteId: string): Promise<Site | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("sites")
    .select("*")
    .eq("id", siteId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load site: ${error.message}`);
  }

  return data;
}

export async function canManageSite(siteId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("can_manage_site", {
    target_site_id: siteId,
  });

  if (error) {
    throw new Error(`Unable to verify site permissions: ${error.message}`);
  }

  return data;
}

export async function getSiteEvidence(
  siteId: string,
): Promise<StoredEvidence[]> {
  const supabase = await createSupabaseServerClient();
  const { data: evidence, error } = await supabase
    .from("evidence")
    .select("*")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`Unable to load site evidence: ${error.message}`);
  }

  return Promise.all(
    evidence.map(async (item) => {
      const mimeType = item.mime_type;
      if (item.bucket_id !== EVIDENCE_BUCKET || !isEvidenceMimeType(mimeType)) {
        throw new Error("Site evidence contains invalid storage metadata.");
      }
      const { data, error: signedUrlError } = await supabase.storage
        .from(EVIDENCE_BUCKET)
        .createSignedUrl(item.storage_path, 60);
      if (signedUrlError) {
        throw new Error(
          `Unable to prepare evidence preview: ${signedUrlError.message}`,
        );
      }

      return { ...item, mime_type: mimeType, signedUrl: data.signedUrl };
    }),
  );
}

export async function getEvidenceById(
  evidenceId: string,
): Promise<StoredEvidence | null> {
  const supabase = await createSupabaseServerClient();
  const { data: item, error } = await supabase
    .from("evidence")
    .select("*")
    .eq("id", evidenceId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load evidence: ${error.message}`);
  }
  if (
    !item ||
    item.bucket_id !== EVIDENCE_BUCKET ||
    !isEvidenceMimeType(item.mime_type)
  ) {
    return null;
  }

  const mimeType = item.mime_type;
  if (!isEvidenceMimeType(mimeType)) {
    return null;
  }

  const { data, error: signedUrlError } = await supabase.storage
    .from(EVIDENCE_BUCKET)
    .createSignedUrl(item.storage_path, 60);
  if (signedUrlError) {
    throw new Error(`Unable to prepare evidence preview: ${signedUrlError.message}`);
  }

  return { ...item, mime_type: mimeType, signedUrl: data.signedUrl };
}

export async function getVoiceCandidate(
  candidateId: string,
): Promise<VoiceCandidate | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("voice_candidates")
    .select("*")
    .eq("id", candidateId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load the voice candidate: ${error.message}`);
  }

  return data;
}

export async function getPendingVoiceCandidates(
  siteId: string,
): Promise<VoiceCandidate[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("voice_candidates")
    .select("*")
    .eq("site_id", siteId)
    .eq("review_status", "pending_review")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load pending voice candidates: ${error.message}`);
  }

  return data;
}

export async function getTimelineEvents(
  siteId?: string,
  limit?: number,
): Promise<TimelineEvent[]> {
  const supabase = await createSupabaseServerClient();
  let eventQuery = supabase
    .from("site_events")
    .select("*")
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (siteId) {
    eventQuery = eventQuery.eq("site_id", siteId);
  }

  if (limit) {
    eventQuery = eventQuery.limit(limit);
  }

  const { data: events, error: eventError } = await eventQuery;
  if (eventError) {
    throw new Error(`Unable to load site updates: ${eventError.message}`);
  }

  if (events.length === 0) {
    return [];
  }

  const eventIds = events.map((event) => event.id);
  const [siteNames, historyResult] = await Promise.all([
    getSiteNames([
      ...new Set(events.map((event) => event.site_id)),
    ]),
    supabase
      .from("event_status_history")
      .select("*")
      .in("event_id", eventIds)
      .order("changed_at", { ascending: false }),
  ]);

  if (historyResult.error) {
    throw new Error(
      `Unable to load update history: ${historyResult.error.message}`,
    );
  }

  const historyByEvent = new Map<string, EventStatusHistory[]>();
  historyResult.data.forEach((entry) => {
    const entries = historyByEvent.get(entry.event_id) ?? [];
    entries.push(entry);
    historyByEvent.set(entry.event_id, entries);
  });

  return events.map((event) => ({
    ...event,
    siteName: siteNames.get(event.site_id) ?? "Site",
    history: historyByEvent.get(event.id) ?? [],
  }));
}

export function getStatusLabel(status: SiteEventStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}
