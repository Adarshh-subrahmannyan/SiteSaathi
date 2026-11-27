import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { readBoundedFormData } from "@/lib/bounded-form-data";
import {
  createEvidencePath,
  EVIDENCE_BUCKET,
  MAX_EVIDENCE_BYTES,
  removeUploadedObject,
  sanitizeFileName,
  validateUploadedFile,
} from "@/lib/evidence";
import { getSupabasePublicConfig } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const requestLimit = MAX_EVIDENCE_BYTES + 64 * 1024;
const eventIdSchema = z.string().uuid();

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ siteId: string }> },
) {
  if (!getSupabasePublicConfig()) {
    return NextResponse.json(
      { error: "Site storage is not configured." },
      { status: 503 },
    );
  }

  const { siteId } = await params;
  if (!z.string().uuid().safeParse(siteId).success) {
    return NextResponse.json({ error: "Invalid site." }, { status: 400 });
  }

  let formData: FormData;
  try {
    const parsedForm = await readBoundedFormData(request, requestLimit);
    if (parsedForm.tooLarge) {
      return NextResponse.json(
        { error: "Files must be 12 MB or smaller." },
        { status: 413 },
      );
    }
    formData = parsedForm.formData;
  } catch {
    return NextResponse.json(
      { error: "Unable to read the upload. Choose a valid file and retry." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Choose an image or PDF to upload." },
      { status: 400 },
    );
  }

  const mimeType = await validateUploadedFile(file, "evidence");
  if (!mimeType) {
    return NextResponse.json(
      {
        error:
          "Unsupported file. Upload a JPEG, PNG, WebP image, or PDF up to 12 MB.",
      },
      { status: 415 },
    );
  }

  const rawEventId = formData.get("event_id");
  const eventId =
    typeof rawEventId === "string" && rawEventId.length > 0
      ? rawEventId
      : null;
  if (eventId && !eventIdSchema.safeParse(eventId).success) {
    return NextResponse.json(
      { error: "Choose a valid site update." },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }
  if (!userData.user) {
    return NextResponse.json({ error: "Sign in to upload evidence." }, { status: 401 });
  }

  const { data: canAccess, error: accessError } = await supabase.rpc(
    "can_access_site",
    { target_site_id: siteId },
  );
  if (accessError) {
    throw new Error(`Unable to verify site access: ${accessError.message}`);
  }
  if (!canAccess) {
    return NextResponse.json({ error: "Site not found." }, { status: 404 });
  }

  const storagePath = createEvidencePath(siteId, userData.user.id, mimeType);
  const safeName = sanitizeFileName(file.name, mimeType);
  const { error: uploadError } = await supabase.storage
    .from(EVIDENCE_BUCKET)
    .upload(storagePath, file, {
      contentType: mimeType,
      upsert: false,
      cacheControl: "0",
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Evidence could not be stored. Check your connection and retry." },
      { status: 502 },
    );
  }

  const { data: evidence, error: evidenceError } = await supabase
    .from("evidence")
    .insert({
      site_id: siteId,
      site_event_id: eventId,
      uploaded_by: userData.user.id,
      bucket_id: EVIDENCE_BUCKET,
      storage_path: storagePath,
      file_name: safeName,
      mime_type: mimeType,
      size_bytes: file.size,
    })
    .select("id")
    .single();

  if (evidenceError) {
    try {
      await removeUploadedObject(supabase, storagePath);
    } catch (cleanupError) {
      throw new Error(
        `Evidence metadata save failed and the uploaded object could not be removed. ${String(cleanupError)}`,
      );
    }
    return NextResponse.json(
      { error: "Evidence metadata could not be saved. Please retry." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    { id: evidence.id, fileName: safeName },
    {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
