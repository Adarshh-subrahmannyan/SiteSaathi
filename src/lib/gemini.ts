import "server-only";

import {
  voiceExtractionSchema,
  type VoiceExtraction,
} from "@/lib/voice-contract";

const MODEL = "gemini-3.8-flash";
const INTERACTIONS_URL =
  "https://generativelanguage.googleapis.com/v1beta/interactions";

const responseSchema = {
  type: "object",
  properties: {
    language: { type: "string" },
    transcript: { type: "string" },
    event_type: {
      type: "string",
      enum: [
        "material_delivery",
        "attendance",
        "work_progress",
        "site_observation",
        "other",
      ],
    },
    occurred_on: { type: ["string", "null"] },
    fields: {
      type: "object",
      properties: {
        material: { type: ["string", "null"] },
        quantity: { type: ["number", "null"] },
        unit: { type: ["string", "null"] },
        worker_count: { type: ["integer", "null"] },
        progress: { type: ["string", "null"] },
        location: { type: ["string", "null"] },
      },
      required: [
        "material",
        "quantity",
        "unit",
        "worker_count",
        "progress",
        "location",
      ],
      additionalProperties: false,
    },
    uncertainties: {
      type: "array",
      items: { type: "string" },
    },
    confirmation_required: { type: "boolean" },
  },
  required: [
    "language",
    "transcript",
    "event_type",
    "occurred_on",
    "fields",
    "uncertainties",
    "confirmation_required",
  ],
  additionalProperties: false,
} as const;

const extractionPrompt = `Transcribe this construction-site recording verbatim and extract only clearly stated facts.
Preserve the spoken language, original wording, technical terms, and code-switching in the transcript. Do not translate or clean up the transcript.
Use null for every field that is not explicitly stated. Never infer a date, quantity, unit, material, worker count, location, or completion. A vague amount is not an exact quantity.
Set occurred_on only when a calendar date is explicitly spoken; otherwise use null. Use an ISO date (YYYY-MM-DD) when stated.
Use the closest event_type from the allowed values. Put unclear, missing, or conflicting information into uncertainties.
If the audio is unclear, transcribe only intelligible words and describe what needs repeating in uncertainties. Do not guess missing speech.
confirmation_required must always be true. The result is a candidate for human review, never a confirmed record.`;

export class GeminiConfigurationError extends Error {
  constructor() {
    super("GEMINI_API_KEY is not configured on the server.");
    this.name = "GeminiConfigurationError";
  }
}

export class GeminiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiRequestError";
  }
}

function getApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigurationError();
  }
  return apiKey;
}

export async function extractVoiceUpdate(
  audio: Buffer,
  mimeType: string,
): Promise<VoiceExtraction> {
  const apiKey = getApiKey();
  let response: Response;

  try {
    response = await fetch(INTERACTIONS_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
        "api-revision": "2026-05-20",
      },
      body: JSON.stringify({
        model: MODEL,
        input: [
          { type: "text", text: extractionPrompt },
          {
            type: "audio",
            data: audio.toString("base64"),
            mime_type: mimeType,
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: responseSchema,
        },
      }),
      signal: AbortSignal.timeout(90_000),
      cache: "no-store",
    });
  } catch {
    throw new GeminiRequestError(
      "The transcription service could not be reached. Try again shortly.",
    );
  }

  if (!response.ok) {
    throw new GeminiRequestError(
      `The transcription service returned status ${response.status}. Try again shortly.`,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new GeminiRequestError(
      "The transcription service returned an unreadable response.",
    );
  }

  const outputText =
    typeof payload === "object" &&
    payload !== null &&
    "output_text" in payload &&
    typeof payload.output_text === "string"
      ? payload.output_text
      : null;

  if (!outputText) {
    throw new GeminiRequestError(
      "The recording did not produce a transcript. Please record it again.",
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(outputText);
  } catch {
    throw new GeminiRequestError(
      "The transcription result could not be validated. Please try again.",
    );
  }

  const parsed = voiceExtractionSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new GeminiRequestError(
      "The transcription result did not match the required review format. Please try again.",
    );
  }

  return parsed.data;
}
