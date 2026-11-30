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
import {
  classifyEvidenceCategory,
  type EvidenceListItem,
  type LinkedEventSummary,
} from "@/lib/evidence-meta";
import type { RetrievedSiteEvent } from "@/lib/ask-contract";

export type Site = Database["public"]["Tables"]["sites"]["Row"];
export type SiteEvent = Database["public"]["Tables"]["site_events"]["Row"];
export type EventStatusHistory =
  Database["public"]["Tables"]["event_status_history"]["Row"];
export type Organization =
  Database["public"]["Tables"]["organizations"]["Row"];
export type VoiceCandidate =
  Database["public"]["Tables"]["voice_candidates"]["Row"];
export type SiteInvite =
  Database["public"]["Tables"]["site_invites"]["Row"];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

export type TimelineEventEvidence = {
  id: string;
  file_name: string;
  mime_type: string;
};

export type TimelineEvent = SiteEvent & {
  siteName: string;
  authorName: string;
  history: EventStatusHistory[];
  evidence: TimelineEventEvidence[];
};

export type WorkspaceVoiceCandidate = VoiceCandidate & {
  siteName: string;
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

/**
 * Resolves display names for users across the provided site IDs.
 * Falls back cleanly to the current user's own profile when optional
 * `get_site_member_profiles` RPC is not yet applied on the remote DB.
 */
async function getAuthorNameMap(
  siteIds: string[],
  currentUserId: string,
): Promise<Map<string, string>> {
  const supabase = await createSupabaseServerClient();
  const map = new Map<string, string>();

  const { data: ownProfile } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("id", currentUserId)
    .maybeSingle();

  if (ownProfile?.full_name?.trim()) {
    map.set(currentUserId, ownProfile.full_name.trim());
  }

  await Promise.all(
    siteIds.map(async (siteId) => {
      const { data, error } = await supabase.rpc("get_site_member_profiles", {
        target_site_id: siteId,
      });
      if (error || !Array.isArray(data)) {
        return;
      }
      for (const row of data) {
        if (row.full_name?.trim()) {
          map.set(row.user_id, row.full_name.trim());
        }
      }
    }),
  );

  return map;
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
  if (!isUuid(siteId)) {
    return null;
  }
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

export async function getSiteInvites(siteId: string): Promise<{
  supported: boolean;
  invites: SiteInvite[];
}> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("site_invites")
    .select("*")
    .eq("site_id", siteId)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    return { supported: false, invites: [] };
  }

  return { supported: true, invites: data };
}

async function enrichEvidenceRows(
  rows: Database["public"]["Tables"]["evidence"]["Row"][],
  currentUserId: string,
): Promise<EvidenceListItem[]> {
  if (rows.length === 0) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const siteIds = [...new Set(rows.map((item) => item.site_id))];
  const eventIds = [
    ...new Set(
      rows
        .map((item) => item.site_event_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const [siteNames, authorNames, eventsResult] = await Promise.all([
    getSiteNames(siteIds),
    getAuthorNameMap(siteIds, currentUserId),
    eventIds.length > 0
      ? supabase
          .from("site_events")
          .select("id, title, status, event_type")
          .in("id", eventIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const eventMap = new Map<string, LinkedEventSummary>();
  if (!eventsResult.error && eventsResult.data) {
    for (const ev of eventsResult.data) {
      eventMap.set(ev.id, {
        id: ev.id,
        title: ev.title,
        status: ev.status,
        event_type: ev.event_type,
      });
    }
  }

  return Promise.all(
    rows.map(async (item) => {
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

      const linkedEvent = item.site_event_id
        ? (eventMap.get(item.site_event_id) ?? null)
        : null;

      const uploaderName =
        item.uploaded_by === currentUserId
          ? authorNames.get(item.uploaded_by)
            ? `You (${authorNames.get(item.uploaded_by)})`
            : "You"
          : (authorNames.get(item.uploaded_by) ?? "Site member");

      return {
        id: item.id,
        site_id: item.site_id,
        site_event_id: item.site_event_id,
        uploaded_by: item.uploaded_by,
        file_name: item.file_name,
        mime_type: mimeType,
        size_bytes: item.size_bytes,
        created_at: item.created_at,
        signedUrl: data.signedUrl,
        siteName: siteNames.get(item.site_id) ?? "Site",
        uploaderName,
        category: classifyEvidenceCategory(
          item.file_name,
          mimeType,
          linkedEvent?.event_type,
        ),
        linkedEvent,
      };
    }),
  );
}

export async function getSiteEvidence(
  siteId: string,
  limit = 50,
): Promise<EvidenceListItem[]> {
  const supabase = await createSupabaseServerClient();
  const [user, evidenceResult] = await Promise.all([
    getCurrentUser(),
    supabase
      .from("evidence")
      .select("*")
      .eq("site_id", siteId)
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  if (evidenceResult.error) {
    throw new Error(
      `Unable to load site evidence: ${evidenceResult.error.message}`,
    );
  }

  return enrichEvidenceRows(evidenceResult.data, user.id);
}

export async function getEvidenceById(
  evidenceId: string,
): Promise<StoredEvidence | null> {
  if (!isUuid(evidenceId)) {
    return null;
  }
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
  if (!isUuid(candidateId)) {
    return null;
  }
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
  siteId?: string,
  limit = 20,
): Promise<WorkspaceVoiceCandidate[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("voice_candidates")
    .select("*")
    .eq("review_status", "pending_review")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (siteId) {
    query = query.eq("site_id", siteId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Unable to load pending voice candidates: ${error.message}`);
  }

  if (data.length === 0) {
    return [];
  }

  const siteNames = await getSiteNames([
    ...new Set(data.map((candidate) => candidate.site_id)),
  ]);

  return data.map((candidate) => ({
    ...candidate,
    siteName: siteNames.get(candidate.site_id) ?? "Site",
  }));
}

export async function getTimelineEvents(
  siteId?: string,
  limit?: number,
): Promise<TimelineEvent[]> {
  const supabase = await createSupabaseServerClient();
  const user = await getCurrentUser();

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
  const siteIds = [...new Set(events.map((event) => event.site_id))];

  const [siteNames, authorNames, historyResult, evidenceResult] =
    await Promise.all([
      getSiteNames(siteIds),
      getAuthorNameMap(siteIds, user.id),
      supabase
        .from("event_status_history")
        .select("*")
        .in("event_id", eventIds)
        .order("changed_at", { ascending: false }),
      supabase
        .from("evidence")
        .select("id, site_event_id, file_name, mime_type")
        .in("site_event_id", eventIds)
        .order("created_at", { ascending: false }),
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

  const evidenceByEvent = new Map<string, TimelineEventEvidence[]>();
  if (!evidenceResult.error && evidenceResult.data) {
    evidenceResult.data.forEach((ev) => {
      if (!ev.site_event_id) return;
      const list = evidenceByEvent.get(ev.site_event_id) ?? [];
      list.push({
        id: ev.id,
        file_name: ev.file_name,
        mime_type: ev.mime_type,
      });
      evidenceByEvent.set(ev.site_event_id, list);
    });
  }

  return events.map((event) => {
    const resolvedName = authorNames.get(event.created_by);
    const authorName =
      event.created_by === user.id
        ? resolvedName
          ? `You (${resolvedName})`
          : "You"
        : (resolvedName ?? "Site member");

    return {
      ...event,
      siteName: siteNames.get(event.site_id) ?? "Site",
      authorName,
      history: historyByEvent.get(event.id) ?? [],
      evidence: evidenceByEvent.get(event.id) ?? [],
    };
  });
}

export function getStatusLabel(status: SiteEventStatus | "pending_review"): string {
  if (status === "pending_review") return "Needs review";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export async function getRetrievedSiteEvents(
  siteId: string,
  query?: string,
): Promise<RetrievedSiteEvent[]> {
  const supabase = await createSupabaseServerClient();

  const { data: events, error: eventError } = await supabase
    .from("site_events")
    .select("*")
    .eq("site_id", siteId)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(40);

  if (eventError) {
    throw new Error(`Unable to load site events: ${eventError.message}`);
  }

  if (!events || events.length === 0) {
    return [];
  }

  const { data: evidenceItems } = await supabase
    .from("evidence")
    .select("*")
    .eq("site_id", siteId)
    .not("site_event_id", "is", null);

  const evidenceByEvent = new Map<
    string,
    Array<{ id: string; file_name: string; mime_type: string; signedUrl?: string }>
  >();

  if (evidenceItems && evidenceItems.length > 0) {
    for (const item of evidenceItems) {
      if (!item.site_event_id) continue;
      const current = evidenceByEvent.get(item.site_event_id) ?? [];
      let signedUrl: string | undefined;
      try {
        const { data } = await supabase.storage
          .from(EVIDENCE_BUCKET)
          .createSignedUrl(item.storage_path, 60);
        signedUrl = data?.signedUrl;
      } catch {
        // Fall back gracefully if signed URL creation fails
      }

      current.push({
        id: item.id,
        file_name: item.file_name,
        mime_type: item.mime_type,
        signedUrl,
      });
      evidenceByEvent.set(item.site_event_id, current);
    }
  }

  const retrieved: RetrievedSiteEvent[] = events.map((event) => ({
    id: event.id,
    title: event.title,
    details: event.details,
    occurred_on: event.occurred_on,
    status: event.status,
    event_type: event.event_type,
    source: event.source,
    transcript: event.transcript,
    structured_fields: event.structured_fields,
    created_at: event.created_at,
    linkedEvidence: evidenceByEvent.get(event.id) ?? [],
  }));

  if (!query || !query.trim()) {
    return retrieved;
  }

  const queryTerms = query
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  if (queryTerms.length === 0) {
    return retrieved;
  }

  const matches: RetrievedSiteEvent[] = [];
  const nonMatches: RetrievedSiteEvent[] = [];

  for (const event of retrieved) {
    const haystack = [
      event.title,
      event.details,
      event.transcript ?? "",
      event.event_type,
      event.status,
      JSON.stringify(event.structured_fields),
      ...(event.linkedEvidence?.map((e) => e.file_name) ?? []),
    ]
      .join(" ")
      .toLowerCase();

    if (queryTerms.some((term) => haystack.includes(term))) {
      matches.push(event);
    } else {
      nonMatches.push(event);
    }
  }

  return [...matches, ...nonMatches.slice(0, Math.max(0, 15 - matches.length))];
}

export async function getSuggestedSiteQuestions(
  siteId: string,
): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const { data: events } = await supabase
    .from("site_events")
    .select("event_type, status, structured_fields")
    .eq("site_id", siteId)
    .limit(20);

  const suggestions = new Set<string>();

  if (!events || events.length === 0) {
    return [
      "What updates have been reported so far?",
      "Are any material deliveries recorded?",
      "Has any work progress been documented?",
    ];
  }

  const types = new Set(events.map((e) => e.event_type));
  const hasDisputed = events.some((e) => e.status === "disputed");

  if (types.has("material_delivery")) {
    suggestions.add("What materials have been delivered to this site?");
  }
  if (types.has("attendance")) {
    suggestions.add("What was the worker attendance count?");
  }
  if (types.has("work_progress")) {
    suggestions.add("What work progress was reported recently?");
  }
  if (hasDisputed) {
    suggestions.add("Which site records are currently disputed?");
  }

  suggestions.add("What was the most recent update recorded on this site?");

  return Array.from(suggestions).slice(0, 4);
}

export async function getAllAccessibleEvidence(
  limit = 60,
): Promise<EvidenceListItem[]> {
  const supabase = await createSupabaseServerClient();
  const [user, evidenceResult] = await Promise.all([
    getCurrentUser(),
    supabase
      .from("evidence")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  if (evidenceResult.error) {
    throw new Error(`Unable to load evidence: ${evidenceResult.error.message}`);
  }

  return enrichEvidenceRows(evidenceResult.data, user.id);
}
