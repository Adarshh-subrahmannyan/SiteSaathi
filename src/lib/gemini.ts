import "server-only";

import {
  voiceExtractionSchema,
  type VoiceExtraction,
} from "@/lib/voice-contract";
import {
  rawGeminiAskResponseSchema,
  type AskSiteResult,
  type GroundedSource,
  type RetrievedSiteEvent,
} from "@/lib/ask-contract";

const MODELS = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
] as const;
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

const askSiteResponseSchema = {
  type: "object",
  properties: {
    answer: { type: "string" },
    sources: {
      type: "array",
      items: {
        type: "object",
        properties: {
          event_id: { type: "string" },
          evidence_ids: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: ["event_id"],
        additionalProperties: false,
      },
    },
    confidence_note: { type: "string" },
    insufficient_evidence: { type: "boolean" },
  },
  required: ["answer", "sources", "confidence_note", "insufficient_evidence"],
  additionalProperties: false,
} as const;

const askSiteSystemInstruction = `You are SiteSaathi's grounded site memory assistant for residential construction sites.
Your sole job is to answer user queries strictly using only the provided site events and evidence records.

STRICT CONSTRAINTS:
1. ONLY use information explicitly stated in the provided Site Events and Evidence records.
2. DO NOT assume, guess, or use external knowledge to fabricate quantities, dates, attendance numbers, materials, progress, or site facts.
3. If the provided records do NOT contain enough information to answer the question, set "insufficient_evidence": true, clearly explain in "answer" that the site records do not contain this information (e.g. "Not found in site records"), and leave "sources" as an empty array [].
4. Every fact in your answer must cite the corresponding event_id in "sources". If an event has linked evidence, you may cite its evidence_id in "evidence_ids".
5. NEVER invent or hallucinate event IDs or evidence IDs. Use ONLY IDs that appear in the provided context.
6. Check the status of each cited event:
   - "reported": Mention that it is an unverified/reported entry.
   - "documented": Backed by photos or documents.
   - "confirmed": Confirmed by a supervisor/manager.
   - "disputed": Explicitly warn the user that this update is currently disputed!
7. Keep answers clear, direct, and concise for site supervisors and field teams.`;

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

function getInteractionOutputText(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;

  if (
    "output_text" in payload &&
    typeof payload.output_text === "string" &&
    payload.output_text.trim()
  ) {
    return payload.output_text;
  }

  if (!("steps" in payload) || !Array.isArray(payload.steps)) return null;

  const outputSteps = payload.steps.filter(
    (step): step is { type: string; content: unknown[] } =>
      typeof step === "object" &&
      step !== null &&
      "type" in step &&
      step.type === "model_output" &&
      "content" in step &&
      Array.isArray(step.content),
  );
  const lastOutputStep = outputSteps.at(-1);
  if (!lastOutputStep) return null;

  const text = lastOutputStep.content
    .filter(
      (content): content is { type: string; text: string } =>
        typeof content === "object" &&
        content !== null &&
        "type" in content &&
        content.type === "text" &&
        "text" in content &&
        typeof content.text === "string",
    )
    .map((content) => content.text)
    .join("");

  return text.trim() ? text : null;
}

function getApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigurationError();
  }
  return apiKey;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

const FALLBACK_STATUSES = new Set([404, 429, 503]);

async function requestGeminiInteraction(
  bodyWithoutModel: Record<string, unknown>,
  timeoutMs: number,
  unreachableMessage: string,
  statusErrorPrefix: string,
): Promise<unknown> {
  const apiKey = getApiKey();
  let lastStatus: number | null = null;

  for (const model of MODELS) {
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
          ...bodyWithoutModel,
          model,
        }),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch {
      throw new GeminiRequestError(unreachableMessage);
    }

    if (response.ok) {
      try {
        return await response.json();
      } catch {
        throw new GeminiRequestError(
          `${statusErrorPrefix} returned an unreadable response.`,
        );
      }
    }

    lastStatus = response.status;
    if (!FALLBACK_STATUSES.has(response.status)) {
      throw new GeminiRequestError(
        `${statusErrorPrefix} returned status ${response.status}. Try again shortly.`,
      );
    }
  }

  throw new GeminiRequestError(
    `${statusErrorPrefix} returned status ${lastStatus ?? 503}. Try again shortly.`,
  );
}

function parseVoiceExtractionPayload(payload: unknown): VoiceExtraction {
  const outputText = getInteractionOutputText(payload);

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

export async function extractVoiceUpdate(
  audio: Buffer,
  mimeType: string,
): Promise<VoiceExtraction> {
  const payload = await requestGeminiInteraction(
    {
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
    },
    90_000,
    "The transcription service could not be reached. Try again shortly.",
    "The transcription service",
  );

  return parseVoiceExtractionPayload(payload);
}

const transcriptExtractionPrompt = `Convert this browser-recognized construction-site speech transcript into structured candidate fields.
Preserve the provided transcript text verbatim in the transcript field (do not translate or rewrite it).
Extract only clearly stated facts. Use null for every field that is not explicitly stated. Never infer a date, quantity, unit, material, worker count, location, or completion. A vague amount is not an exact quantity.
Set occurred_on only when a calendar date is explicitly stated; otherwise use null. Use an ISO date (YYYY-MM-DD) when stated.
Use the closest event_type from the allowed values. Put unclear, missing, or conflicting information into uncertainties.
confirmation_required must always be true. The result is a candidate for human review, never a confirmed record.`;

export async function extractVoiceUpdateFromTranscript(
  transcript: string,
  languageHint?: string,
): Promise<VoiceExtraction> {
  const cleanTranscript = transcript.trim();
  const promptWithContext = languageHint
    ? `${transcriptExtractionPrompt}\n\nRecognized speech language hint: ${languageHint}\nRecognized speech transcript:\n${cleanTranscript}`
    : `${transcriptExtractionPrompt}\n\nRecognized speech transcript:\n${cleanTranscript}`;

  const payload = await requestGeminiInteraction(
    {
      input: [{ type: "text", text: promptWithContext }],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: responseSchema,
      },
    },
    60_000,
    "The transcription service could not be reached. Try again shortly.",
    "The transcription service",
  );

  return parseVoiceExtractionPayload(payload);
}

export async function askGeminiSiteMemory(
  question: string,
  siteName: string,
  events: RetrievedSiteEvent[],
): Promise<AskSiteResult> {
  getApiKey();

  if (events.length === 0) {
    return {
      question,
      answer: `Not found in site records. No updates or records exist for site "${siteName}".`,
      sources: [],
      confidence_note: "No site records available to search.",
      insufficient_evidence: true,
      mode: "gemini",
    };
  }

  const eventsContext = events
    .map((event, i) => {
      const fieldsSummary =
        event.structured_fields &&
        typeof event.structured_fields === "object" &&
        Object.keys(event.structured_fields).length > 0
          ? JSON.stringify(event.structured_fields)
          : "None";

      const linkedEvidenceSummary = event.linkedEvidence?.length
        ? event.linkedEvidence
            .map(
              (ev) =>
                `[evidence_id: ${ev.id}, file: ${ev.file_name}, type: ${ev.mime_type}]`,
            )
            .join("; ")
        : "None";

      return `[Event #${i + 1}]
- event_id: ${event.id}
- title: ${event.title}
- details: ${event.details}
- date: ${event.occurred_on ?? "Not stated"}
- status: ${event.status}
- event_type: ${event.event_type}
- source: ${event.source}
- structured_fields: ${fieldsSummary}
${event.transcript ? `- original_transcript: ${event.transcript}` : ""}
- linked_evidence: ${linkedEvidenceSummary}`;
    })
    .join("\n\n");

  const fullPrompt = `${askSiteSystemInstruction}

SITE NAME: ${siteName}
AVAILABLE SITE RECORDS:
${eventsContext}

QUESTION: ${question}`;

  const payload = await requestGeminiInteraction(
    {
      input: [{ type: "text", text: fullPrompt }],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: askSiteResponseSchema,
      },
    },
    60_000,
    "The site memory service could not be reached. Falling back to keyword search.",
    "The AI service",
  );

  const outputText = getInteractionOutputText(payload);

  if (!outputText) {
    throw new GeminiRequestError("The query did not produce an answer.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(outputText);
  } catch {
    throw new GeminiRequestError(
      "The AI answer could not be validated. Please try again.",
    );
  }

  const parsed = rawGeminiAskResponseSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new GeminiRequestError(
      "The AI response did not match the expected format.",
    );
  }

  const eventMap = new Map(events.map((e) => [e.id, e]));
  const verifiedSources: GroundedSource[] = [];

  for (const src of parsed.data.sources) {
    const realEvent = eventMap.get(src.event_id);
    if (!realEvent) {
      continue;
    }

    const validEvidenceIds = (src.evidence_ids ?? []).filter((eid) =>
      realEvent.linkedEvidence?.some((le) => le.id === eid),
    );

    const validEvidence = (realEvent.linkedEvidence ?? []).filter(
      (le) =>
        validEvidenceIds.length === 0 || validEvidenceIds.includes(le.id),
    );

    verifiedSources.push({
      event_id: realEvent.id,
      title: realEvent.title,
      occurred_on: realEvent.occurred_on,
      status: realEvent.status,
      event_type: realEvent.event_type,
      details: realEvent.details,
      evidence_ids: validEvidenceIds,
      linkedEvidence: validEvidence,
    });
  }

  let statusCaveat = parsed.data.confidence_note || "";
  const disputedCount = verifiedSources.filter(
    (s) => s.status === "disputed",
  ).length;
  const reportedCount = verifiedSources.filter(
    (s) => s.status === "reported",
  ).length;
  const confirmedCount = verifiedSources.filter(
    (s) => s.status === "confirmed",
  ).length;

  if (disputedCount > 0) {
    statusCaveat = `${statusCaveat ? statusCaveat + " · " : ""}Warning: ${disputedCount} source record(s) are disputed by a site manager.`;
  } else if (reportedCount > 0 && confirmedCount === 0) {
    statusCaveat = `${statusCaveat ? statusCaveat + " · " : ""}Note: Grounded in reported updates that have not yet been confirmed by a site manager.`;
  }

  return {
    question,
    answer: parsed.data.answer,
    sources: verifiedSources,
    confidence_note: statusCaveat || "Grounded in verified site records.",
    insufficient_evidence:
      parsed.data.insufficient_evidence ||
      (verifiedSources.length === 0 &&
        parsed.data.answer.toLowerCase().includes("not found")),
    mode: "gemini",
  };
}

export function searchAndAnswerLocally(
  question: string,
  events: RetrievedSiteEvent[],
): AskSiteResult {
  if (events.length === 0) {
    return {
      question,
      answer: "Not found in site records. No records exist for this site.",
      sources: [],
      confidence_note: "No site records available.",
      insufficient_evidence: true,
      mode: "keyword_search",
    };
  }

  const queryTerms = question
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(
      (term) =>
        term.length >= 2 &&
        ![
          "what",
          "when",
          "where",
          "which",
          "who",
          "whom",
          "this",
          "that",
          "there",
          "were",
          "have",
          "been",
          "site",
          "does",
          "about",
        ].includes(term),
    );

  const matched = events.filter((event) => {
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

    return queryTerms.some((term) => haystack.includes(term));
  });

  if (matched.length === 0) {
    return {
      question,
      answer: `Not found in site records. No site records match "${question}".`,
      sources: [],
      confidence_note:
        "Searched site timeline records for matching keywords (Gemini inactive or offline).",
      insufficient_evidence: true,
      mode: "keyword_search",
    };
  }

  const sources: GroundedSource[] = matched.slice(0, 5).map((e) => ({
    event_id: e.id,
    title: e.title,
    occurred_on: e.occurred_on,
    status: e.status,
    event_type: e.event_type,
    details: e.details,
    evidence_ids: e.linkedEvidence?.map((ev) => ev.id) ?? [],
    linkedEvidence: e.linkedEvidence ?? [],
  }));

  const hasDisputed = sources.some((s) => s.status === "disputed");
  const hasReported = sources.some((s) => s.status === "reported");

  let note = `Matched ${matched.length} record(s) via site keyword search.`;
  if (hasDisputed) {
    note += " Warning: Contains disputed records.";
  } else if (hasReported) {
    note += " Note: Some records are unconfirmed reported entries.";
  }

  const summary = matched
    .slice(0, 3)
    .map(
      (e) =>
        `• ${e.title} (${e.occurred_on ?? "Date not recorded"}, Status: ${e.status}): ${e.details}`,
    )
    .join("\n");

  return {
    question,
    answer: `Found ${matched.length} matching site update(s):\n${summary}`,
    sources,
    confidence_note: note,
    insufficient_evidence: false,
    mode: "keyword_search",
  };
}

export async function askSiteQuestion(
  question: string,
  siteName: string,
  events: RetrievedSiteEvent[],
): Promise<AskSiteResult> {
  if (isGeminiConfigured()) {
    try {
      return await askGeminiSiteMemory(question, siteName, events);
    } catch {
      return searchAndAnswerLocally(question, events);
    }
  }

  return searchAndAnswerLocally(question, events);
}
