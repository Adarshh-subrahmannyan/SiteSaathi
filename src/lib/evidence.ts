import "server-only";

import { randomUUID } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export const EVIDENCE_BUCKET = "site-evidence";
export const MAX_EVIDENCE_BYTES = 12 * 1024 * 1024;
export const EVIDENCE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;
export const AUDIO_MIME_TYPES = [
  "audio/webm",
  "audio/ogg",
  "audio/wav",
  "audio/mpeg",
  "audio/mp4",
  "audio/aac",
] as const;

export type EvidenceMimeType =
  | (typeof EVIDENCE_MIME_TYPES)[number]
  | (typeof AUDIO_MIME_TYPES)[number];
export type EvidenceKind = "evidence" | "audio";

const signatureMimeAliases: Record<string, string[]> = {
  "audio/webm": ["video/webm"],
  "audio/mp4": ["video/mp4"],
};

const fileExtensions: Record<EvidenceMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
};

export type StoredEvidence = {
  id: string;
  site_id: string;
  site_event_id: string | null;
  uploaded_by: string;
  bucket_id: string;
  storage_path: string;
  file_name: string;
  mime_type: EvidenceMimeType;
  size_bytes: number;
  created_at: string;
  signedUrl: string;
};

export async function validateUploadedFile(
  file: File,
  kind: EvidenceKind,
): Promise<EvidenceMimeType | null> {
  if (file.size < 1 || file.size > MAX_EVIDENCE_BYTES) {
    return null;
  }

  const declaredMime = file.type.split(";")[0]?.trim().toLowerCase();
  const allowed =
    kind === "audio" ? AUDIO_MIME_TYPES : EVIDENCE_MIME_TYPES;
  if (!allowed.includes(declaredMime as never)) {
    return null;
  }

  const bytes = Buffer.from(await file.slice(0, 4100).arrayBuffer());
  const detected = await fileTypeFromBuffer(bytes);
  if (!detected) {
    return null;
  }

  const expectedMime = declaredMime as EvidenceMimeType;
  const actualMatches =
    detected.mime === expectedMime ||
    (signatureMimeAliases[expectedMime]?.includes(detected.mime) ?? false);

  return actualMatches ? expectedMime : null;
}

export function sanitizeFileName(name: string, mimeType: EvidenceMimeType): string {
  const normalized = name
    .normalize("NFKC")
    .replaceAll("\\", "/")
    .split("/")
    .at(-1)
    ?.replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 180);

  return normalized || `site-evidence.${fileExtensions[mimeType]}`;
}

export function createEvidencePath(
  siteId: string,
  userId: string,
  mimeType: EvidenceMimeType,
): string {
  return `${siteId}/${userId}/${randomUUID()}.${fileExtensions[mimeType]}`;
}

export async function removeUploadedObject(
  supabase: SupabaseClient<Database>,
  storagePath: string,
): Promise<void> {
  const { error } = await supabase.storage
    .from(EVIDENCE_BUCKET)
    .remove([storagePath]);

  if (error) {
    throw new Error(`Unable to remove a failed evidence upload: ${error.message}`);
  }
}

export function isAudioMimeType(value: string): value is (typeof AUDIO_MIME_TYPES)[number] {
  return AUDIO_MIME_TYPES.some((mimeType) => mimeType === value);
}


export function isEvidenceMimeType(value: string): value is EvidenceMimeType {
  return (
    EVIDENCE_MIME_TYPES.some((mimeType) => mimeType === value) ||
    isAudioMimeType(value)
  );
}
