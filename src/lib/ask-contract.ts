import { z } from "zod";
import type { SiteEventStatus } from "@/lib/supabase/database.types";

export const askQuestionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, "Please ask a question with at least 2 characters.")
    .max(500, "Questions must be under 500 characters."),
});

export type AskQuestionInput = z.infer<typeof askQuestionSchema>;

export const rawGeminiAskResponseSchema = z.object({
  answer: z.string().min(1),
  sources: z
    .array(
      z.object({
        event_id: z.string(),
        evidence_ids: z.array(z.string()).optional().default([]),
      }),
    )
    .default([]),
  confidence_note: z.string().default(""),
  insufficient_evidence: z.boolean().default(false),
});

export type RawGeminiAskResponse = z.infer<typeof rawGeminiAskResponseSchema>;

export type RetrievedSiteEvent = {
  id: string;
  title: string;
  details: string;
  occurred_on: string | null;
  status: SiteEventStatus;
  event_type: string;
  source: "manual" | "voice";
  transcript: string | null;
  structured_fields: unknown;
  created_at: string;
  linkedEvidence?: Array<{
    id: string;
    file_name: string;
    mime_type: string;
    signedUrl?: string;
  }>;
};

export type GroundedSource = {
  event_id: string;
  title: string;
  occurred_on: string | null;
  status: SiteEventStatus;
  event_type: string;
  details: string;
  evidence_ids?: string[];
  linkedEvidence?: Array<{
    id: string;
    file_name: string;
    mime_type: string;
    signedUrl?: string;
  }>;
};

export type AskSiteResult = {
  question: string;
  answer: string;
  sources: GroundedSource[];
  confidence_note: string;
  insufficient_evidence: boolean;
  mode: "gemini" | "keyword_search";
};
