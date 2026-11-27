import type { SiteEventStatus } from "@/lib/supabase/database.types";

export type EvidenceCategory =
  | "photo"
  | "audio"
  | "document"
  | "delivery_slip";

const deliverySlipPattern =
  /(delivery|slip|challan|invoice|bill|receipt|dispatch|waybill)/i;

export function classifyEvidenceCategory(
  fileName: string,
  mimeType: string,
  linkedEventType?: string | null,
): EvidenceCategory {
  if (mimeType.startsWith("audio/")) {
    return "audio";
  }
  if (
    linkedEventType === "material_delivery" ||
    deliverySlipPattern.test(fileName)
  ) {
    return "delivery_slip";
  }
  if (mimeType.startsWith("image/")) {
    return "photo";
  }
  return "document";
}

export function getEvidenceCategoryLabel(category: EvidenceCategory): string {
  switch (category) {
    case "photo":
      return "Photo";
    case "audio":
      return "Audio";
    case "document":
      return "Document";
    case "delivery_slip":
      return "Delivery slip";
  }
}

export const EVENT_TYPE_LABELS: Record<string, string> = {
  manual_update: "Daily update",
  material_delivery: "Material delivery",
  attendance: "Attendance",
  work_progress: "Work progress",
  site_observation: "Site observation",
  other: "Other",
};

export function formatEventTypeLabel(eventType: string): string {
  return EVENT_TYPE_LABELS[eventType] ?? eventType.replaceAll("_", " ");
}

export type LinkedEventSummary = {
  id: string;
  title: string;
  status: SiteEventStatus;
  event_type: string;
};

export type EvidenceListItem = {
  id: string;
  site_id: string;
  site_event_id: string | null;
  uploaded_by: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  signedUrl: string;
  siteName: string;
  uploaderName: string;
  category: EvidenceCategory;
  linkedEvent: LinkedEventSummary | null;
};
