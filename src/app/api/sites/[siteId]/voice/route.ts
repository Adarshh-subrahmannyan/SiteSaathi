import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { readBoundedFormData } from "@/lib/bounded-form-data";
import {
  extractVoiceUpdate,
  GeminiConfigurationError,
  GeminiRequestError,
} from "@/lib/gemini";
import {
  isAudioMimeType,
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
const siteIdSchema = z.string().uuid();

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ siteId: string }> },
) {
  if (!getSupabasePublicConfig()) {
    return NextResponse.json(
      { error: "Site access is not configured." },
      { status: 503 },
    );
  }

  const { siteId } = await params;
  if (!siteIdSchema.safeParse(siteId).success) {
    return NextResponse.json({ error: "Invalid site." }, { status: 400 });
  }

  let formData: FormData;
  try {
    const parsedForm = await readBoundedFormData(request, requestLimit);
    if (parsedForm.tooLarge) {
      return NextResponse.json(
        { error: "Recordings must be 12 MB or smaller." },
        { status: 413 },
      );
    }
    formData = parsedForm.formData;
  } catch {
    return NextResponse.json(
      { error: "Unable to read the recording. Please record it again." },
      { status: 400 },
    );
  }

  const file = formData.get("audio");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Record or choose an audio file first." },
      { status: 400 },
    );
  }

  const mimeType = await validateUploadedFile(file, "audio");
  if (!mimeType || !isAudioMimeType(mimeType)) {
    return NextResponse.json(
      {
        error:
          "Unsupported recording. Use WebM, Ogg, WAV, MP3, MP4/M4A, or AAC audio up to 12 MB.",
      },
      { status: 415 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }
  if (!userData.user) {
    return NextResponse.json({ error: "Sign in to process a recording." }, { status: 401 });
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

  const rawTranscript = formData.get("transcript");
  const recognizedTranscript =
    typeof rawTranscript === "string" ? rawTranscript.trim() : "";
  const rawLanguage = formData.get("language");
  const languageHint =
    typeof rawLanguage === "string" ? rawLanguage.trim() : undefined;

  if (recognizedTranscript.length > 20_000) {
    return NextResponse.json(
      { error: "Recognized transcript exceeds the 20,000 character limit." },
      { status: 400 },
    );
  }

  const todayDate = new Date().toISOString().slice(0, 10);

  let extraction;
  try {
    if (recognizedTranscript) {
      extraction = await extractVoiceUpdate(recognizedTranscript, languageHint);
    } else {
      const audioBuffer = Buffer.from(await file.arrayBuffer());
      extraction = await extractVoiceUpdate(audioBuffer, mimeType);
    }
  } catch (error) {
    if (error instanceof GeminiConfigurationError) {
      extraction = null;
    } else if (error instanceof GeminiRequestError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    } else {
      throw error;
    }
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
      { error: "The original recording could not be stored. Please try again." },
      { status: 502 },
    );
  }

  const defaultFields = {
    material: null,
    quantity: null,
    unit: null,
    worker_count: null,
    progress: null,
    location: null,
  };

  const finalTranscript =
    extraction?.transcript ??
    (recognizedTranscript.trim() || "Audio recorded for review.");

  const { data: candidateId, error: candidateError } = await supabase.rpc(
    "create_voice_candidate",
    {
      target_site_id: siteId,
      target_storage_path: storagePath,
      target_file_name: safeName,
      target_mime_type: mimeType,
      target_size_bytes: file.size,
      detected_language: extraction?.language ?? languageHint ?? "en-IN",
      original_transcript: finalTranscript,
      detected_event_type: extraction?.event_type ?? "site_observation",
      detected_occurred_on: extraction?.occurred_on || todayDate,
      detected_fields: extraction?.fields ?? defaultFields,
      detected_uncertainties:
        extraction?.uncertainties ??
        (recognizedTranscript
          ? ["Automatic structured extraction unavailable; please review fields manually."]
          : ["Audio recorded without recognized transcript; please review and add details."]),
    },
  );

  if (candidateError) {
    try {
      await removeUploadedObject(supabase, storagePath);
    } catch (cleanupError) {
      throw new Error(
        `Voice candidate save failed and the uploaded recording could not be removed. ${String(cleanupError)}`,
      );
    }
    return NextResponse.json(
      { error: "The transcript could not be saved for review. Please retry." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      candidateId,
      preview: {
        language: extraction?.language ?? languageHint ?? "en-IN",
        transcript: finalTranscript,
        eventType: extraction?.event_type ?? "site_observation",
        occurredOn: extraction?.occurred_on || todayDate,
        fields: extraction?.fields ?? defaultFields,
        uncertainties: extraction?.uncertainties ?? [],
      },
    },
    {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
