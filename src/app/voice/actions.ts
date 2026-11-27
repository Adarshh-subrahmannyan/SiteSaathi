"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { editableFieldsSchema } from "@/lib/voice-contract";

export type VoiceReviewState = {
  error?: string;
};

function readFormValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function optionalNumber(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

const reviewSchema = z.object({
  candidateId: z.string().uuid(),
  siteId: z.string().uuid(),
  decision: z.enum(["save_reported", "confirm", "dispute"]),
  transcript: z.string().trim().min(1).max(20000),
  title: z.string().trim().min(1).max(160),
  details: z.string().trim().min(1).max(5000),
  occurredOn: z.union([z.literal(""), z.iso.date()]),
  material: z.string().trim().max(160),
  quantity: z.number().finite().min(0).nullable(),
  unit: z.string().trim().max(80),
  workerCount: z.number().int().min(0).nullable(),
  progress: z.string().trim().max(1000),
  location: z.string().trim().max(200),
  note: z.string().trim().max(1000),
});

export async function reviewVoiceCandidate(
  _previousState: VoiceReviewState,
  formData: FormData,
): Promise<VoiceReviewState> {
  const fields = editableFieldsSchema.safeParse({
    material: readFormValue(formData, "material").trim() || null,
    quantity: optionalNumber(readFormValue(formData, "quantity")),
    unit: readFormValue(formData, "unit").trim() || null,
    worker_count: optionalNumber(readFormValue(formData, "worker_count")),
    progress: readFormValue(formData, "progress").trim() || null,
    location: readFormValue(formData, "location").trim() || null,
  });

  if (!fields.success) {
    return {
      error:
        "Check the extracted values. Quantities and worker counts must be non-negative numbers.",
    };
  }

  const parsed = reviewSchema.safeParse({
    candidateId: readFormValue(formData, "candidate_id"),
    siteId: readFormValue(formData, "site_id"),
    decision: readFormValue(formData, "decision"),
    transcript: readFormValue(formData, "transcript"),
    title: readFormValue(formData, "title"),
    details: readFormValue(formData, "details"),
    occurredOn: readFormValue(formData, "occurred_on"),
    material: fields.data.material ?? "",
    quantity: fields.data.quantity,
    unit: fields.data.unit ?? "",
    workerCount: fields.data.worker_count,
    progress: fields.data.progress ?? "",
    location: fields.data.location ?? "",
    note: readFormValue(formData, "note"),
  });

  if (!parsed.success) {
    return {
      error:
        "Complete the transcript, summary, work date, and extracted fields with valid values.",
    };
  }
  if (parsed.data.decision === "dispute" && !parsed.data.note) {
    return { error: "Add a reason before disputing this candidate." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }
  if (!userData.user) {
    redirect("/auth/login");
  }

  const reviewedFields = {
    material: parsed.data.material || null,
    quantity: parsed.data.quantity,
    unit: parsed.data.unit || null,
    worker_count: parsed.data.workerCount,
    progress: parsed.data.progress || null,
    location: parsed.data.location || null,
  };
  const { data: eventId, error } = await supabase.rpc(
    "review_voice_candidate",
    {
      target_candidate_id: parsed.data.candidateId,
      review_decision: parsed.data.decision,
      reviewed_transcript_value: parsed.data.transcript,
      reviewed_fields_value: reviewedFields,
      reviewed_title_value: parsed.data.title,
      reviewed_details_value: parsed.data.details,
      review_note_value: parsed.data.note || null,
      reviewed_occurred_on: parsed.data.occurredOn || null,
    },
  );

  if (error) {
    return {
      error:
        "This candidate could not be reviewed. It may have already been reviewed or you may not have site access.",
    };
  }

  const resultingStatus =
    parsed.data.decision === "confirm"
      ? "confirmed"
      : parsed.data.decision === "dispute"
        ? "disputed"
        : "reported";

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath(`/sites/${parsed.data.siteId}`);
  redirect(
    `/sites/${parsed.data.siteId}?reviewed=${resultingStatus}&event=${eventId}#event-${eventId}`,
  );
}
