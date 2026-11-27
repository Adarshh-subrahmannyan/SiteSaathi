import { z } from "zod";

export const extractedFieldsSchema = z
  .object({
    material: z.string().max(160).nullable(),
    quantity: z.number().finite().min(0).nullable(),
    unit: z.string().max(80).nullable(),
    worker_count: z.number().int().min(0).nullable(),
    progress: z.string().max(1000).nullable(),
    location: z.string().max(200).nullable(),
  })
  .strict();

export const voiceExtractionSchema = z
  .object({
    language: z.string().max(35),
    transcript: z.string().trim().min(1).max(20000),
    event_type: z.enum([
      "material_delivery",
      "attendance",
      "work_progress",
      "site_observation",
      "other",
    ]),
    occurred_on: z.iso.date().nullable(),
    fields: extractedFieldsSchema,
    uncertainties: z.array(z.string().trim().min(1).max(300)).max(20),
    confirmation_required: z.literal(true),
  })
  .strict();

export type ExtractedFields = z.infer<typeof extractedFieldsSchema>;
export type VoiceExtraction = z.infer<typeof voiceExtractionSchema>;

export const editableFieldsSchema = z
  .object({
    material: z.string().max(160).nullable(),
    quantity: z.number().finite().min(0).nullable(),
    unit: z.string().max(80).nullable(),
    worker_count: z.number().int().min(0).nullable(),
    progress: z.string().max(1000).nullable(),
    location: z.string().max(200).nullable(),
  })
  .strict();

export type EditableFields = z.infer<typeof editableFieldsSchema>;
