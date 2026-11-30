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

const GROQ_WHISPER_MODELS = [
  "whisper-large-v3-turbo",
  "whisper-large-v3",
] as const;
const GROQ_CHAT_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
] as const;
const GROQ_TRANSCRIBE_URL =
  "https://api.groq.com/openai/v1/audio/transcriptions";
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROK_CHAT_URL = "https://api.x.ai/v1/chat/completions";

const AUDIO_EXT_MAP: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/m4a": "m4a",
  "audio/aac": "aac",
  "audio/flac": "flac",
};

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
    super("GROQ_API_KEY is not configured on the server.");
    this.name = "GeminiConfigurationError";
  }
}

export class GeminiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiRequestError";
  }
}

function getGroqMessageContent(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null;
  if (!("choices" in payload) || !Array.isArray(payload.choices)) return null;
  const first = payload.choices[0];
  if (typeof first !== "object" || first === null || !("message" in first)) {
    return null;
  }
  const message = first.message;
  if (
    typeof message !== "object" ||
    message === null ||
    !("content" in message) ||
    typeof message.content !== "string"
  ) {
    return null;
  }
  return message.content.trim() ? message.content : null;
}

function getApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigurationError();
  }
  return apiKey;
}

function getXaiApiKey(): string | null {
  const apiKey = process.env.XAI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return apiKey;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

export function isGrokConfigured(): boolean {
  return Boolean(process.env.XAI_API_KEY?.trim());
}

const FALLBACK_STATUSES = new Set([404, 429, 503]);

async function requestGroqChatJson(
  messages: Array<{ role: "system" | "user"; content: string }>,
  timeoutMs: number,
  unreachableMessage: string,
  statusErrorPrefix: string,
): Promise<string> {
  const apiKey = getApiKey();
  let lastStatus: number | null = null;
  let lastErrorMessage: string | null = null;
  let hadNetworkError = false;

  for (const model of GROQ_CHAT_MODELS) {
    let response: Response;
    try {
      response = await fetch(GROQ_CHAT_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch {
      hadNetworkError = true;
      continue;
    }

    if (response.ok) {
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new GeminiRequestError(
          `${statusErrorPrefix} returned an unreadable response.`,
        );
      }
      const content = getGroqMessageContent(payload);
      if (!content) {
        throw new GeminiRequestError(
          `${statusErrorPrefix} returned an empty response.`,
        );
      }
      return content;
    }

    lastStatus = response.status;
    try {
      const errData = (await response.json()) as {
        error?: { message?: string };
      };
      if (errData?.error?.message) {
        lastErrorMessage = errData.error.message;
      }
    } catch {
      // not JSON
    }

    if (!FALLBACK_STATUSES.has(response.status)) {
      const reason = lastErrorMessage ? `: ${lastErrorMessage}` : "";
      throw new GeminiRequestError(
        `${statusErrorPrefix} returned status ${response.status}${reason}. Try again shortly.`,
      );
    }
  }

  if (lastStatus !== null) {
    const reason = lastErrorMessage ? `: ${lastErrorMessage}` : "";
    throw new GeminiRequestError(
      `${statusErrorPrefix} returned status ${lastStatus}${reason}. Try again shortly.`,
    );
  }
  if (hadNetworkError) {
    throw new GeminiRequestError(unreachableMessage);
  }
  throw new GeminiRequestError(unreachableMessage);
}

async function requestGrokChatJson(
  messages: Array<{ role: "system" | "user"; content: string }>,
  timeoutMs: number,
  unreachableMessage: string,
  statusErrorPrefix: string,
): Promise<string> {
  const apiKey = getXaiApiKey();
  if (!apiKey) {
    throw new GeminiConfigurationError();
  }
  let lastStatus: number | null = null;
  let hadNetworkError = false;

  let response: Response | null = null;
  try {
    response = await fetch(GROK_CHAT_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-3",
        messages,
        temperature: 0,
      }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch {
    hadNetworkError = true;
  }

  if (!response) {
    if (hadNetworkError) {
      throw new GeminiRequestError(unreachableMessage);
    }
    throw new GeminiRequestError(
      `${statusErrorPrefix} could not be reached. Try again shortly.`,
    );
  }

  if (response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new GeminiRequestError(
        `${statusErrorPrefix} returned an unreadable response.`,
      );
    }
    const choices =
      typeof payload === "object" &&
      payload !== null &&
      "choices" in payload &&
      Array.isArray((payload as Record<string, unknown>).choices)
        ? ((payload as Record<string, unknown>).choices as unknown[])
        : null;
    const first = choices?.[0] as Record<string, unknown> | undefined;
    if (
      first &&
      "message" in first &&
      typeof first.message === "object" &&
      first.message !== null
    ) {
      const msg = first.message as Record<string, unknown>;
      const content = msg["content"];
      if (typeof content === "string" && content.trim()) {
        return content.trim();
      }
    }
    throw new GeminiRequestError(
      `${statusErrorPrefix} returned an empty response.`,
    );
  }

  lastStatus = response.status;
  if (!FALLBACK_STATUSES.has(response.status)) {
    throw new GeminiRequestError(
      `${statusErrorPrefix} returned status ${response.status}. Try again shortly.`,
    );
  }

  if (hadNetworkError) {
    throw new GeminiRequestError(unreachableMessage);
  }
  throw new GeminiRequestError(
    `${statusErrorPrefix} returned status ${lastStatus}. Try again shortly.`,
  );
}

const VALID_EVENT_TYPES = new Set([
  "material_delivery",
  "attendance",
  "work_progress",
  "site_observation",
  "other",
]);

function normalizeNullableString(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : null;
}

function normalizeNullableNumber(
  value: unknown,
  integer = false,
): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return integer ? Math.round(value) : value;
  }
  if (typeof value === "string") {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed) && parsed >= 0) {
      return integer ? Math.round(parsed) : parsed;
    }
  }
  return null;
}

function normalizeVoiceJson(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return raw;
  }
  const src = raw as Record<string, unknown>;
  const uncertainties = Array.isArray(src.uncertainties)
    ? src.uncertainties
        .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
        .map((u) => u.trim().slice(0, 300))
        .slice(0, 20)
    : [];

  const todayDate = new Date().toISOString().slice(0, 10);
  let occurred_on = todayDate;
  if (typeof src.occurred_on === "string") {
    const trimmed = src.occurred_on.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      occurred_on = trimmed;
    }
  }

  const rawEventType =
    typeof src.event_type === "string"
      ? src.event_type.trim().toLowerCase().replace(/\s+/g, "_")
      : "other";
  const event_type = VALID_EVENT_TYPES.has(rawEventType)
    ? rawEventType
    : "other";

  const rawFields =
    typeof src.fields === "object" &&
    src.fields !== null &&
    !Array.isArray(src.fields)
      ? (src.fields as Record<string, unknown>)
      : {};

  const fields = {
    material: normalizeNullableString(rawFields.material, 160),
    quantity: normalizeNullableNumber(rawFields.quantity, false),
    unit: normalizeNullableString(rawFields.unit, 80),
    worker_count: normalizeNullableNumber(rawFields.worker_count, true),
    progress: normalizeNullableString(rawFields.progress, 1000),
    location: normalizeNullableString(rawFields.location, 200),
  };

  const language =
    typeof src.language === "string" && src.language.trim().length > 0
      ? src.language.trim().slice(0, 35)
      : "en-IN";

  const transcript =
    typeof src.transcript === "string"
      ? src.transcript.trim().slice(0, 20000)
      : "";

  return {
    language,
    transcript,
    event_type,
    occurred_on,
    fields,
    uncertainties,
    confirmation_required: true,
  };
}

function parseVoiceExtractionText(outputText: string): VoiceExtraction {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(outputText);
  } catch {
    throw new GeminiRequestError(
      "The transcription result could not be validated. Please try again.",
    );
  }

  const parsed = voiceExtractionSchema.safeParse(normalizeVoiceJson(parsedJson));
  if (!parsed.success) {
    throw new GeminiRequestError(
      "The transcription result did not match the required review format. Please try again.",
    );
  }

  return parsed.data;
}

export async function transcribeAudioWithGroq(
  audio: Buffer,
  mimeType: string,
): Promise<{ text: string; language?: string }> {
  const apiKey = getApiKey();
  const cleanMime = mimeType.split(";")[0]?.trim().toLowerCase() || "audio/webm";
  const ext = AUDIO_EXT_MAP[cleanMime] ?? "webm";
  let lastStatus: number | null = null;
  let lastErrorMessage: string | null = null;
  let hadNetworkError = false;

  for (const model of GROQ_WHISPER_MODELS) {
    const formData = new FormData();
    const audioBlob = new Blob([new Uint8Array(audio)], { type: cleanMime });
    formData.append("file", audioBlob, `recording.${ext}`);
    formData.append("model", model);
    formData.append("response_format", "verbose_json");

    let response: Response;
    try {
      response = await fetch(GROQ_TRANSCRIBE_URL, {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiKey}`,
        },
        body: formData,
        signal: AbortSignal.timeout(45_000),
        cache: "no-store",
      });
    } catch {
      hadNetworkError = true;
      continue;
    }

    if (response.ok) {
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new GeminiRequestError(
          "The transcription service returned an unreadable response.",
        );
      }
      if (
        typeof payload === "object" &&
        payload !== null &&
        "text" in payload &&
        typeof payload.text === "string" &&
        payload.text.trim()
      ) {
        const language =
          "language" in payload && typeof payload.language === "string"
            ? payload.language
            : undefined;
        return { text: payload.text.trim(), language };
      }
      throw new GeminiRequestError(
        "The recording did not produce a transcript. Please record it again.",
      );
    }

    lastStatus = response.status;
    try {
      const errData = (await response.json()) as { error?: { message?: string } };
      if (errData?.error?.message) {
        lastErrorMessage = errData.error.message;
      }
    } catch {
      // Body wasn't JSON
    }

    if (!FALLBACK_STATUSES.has(response.status)) {
      const reason = lastErrorMessage ? `: ${lastErrorMessage}` : "";
      throw new GeminiRequestError(
        `The transcription service returned status ${response.status}${reason}. Try again shortly.`,
      );
    }
  }

  if (lastStatus !== null) {
    const reason = lastErrorMessage ? `: ${lastErrorMessage}` : "";
    throw new GeminiRequestError(
      `The transcription service returned status ${lastStatus}${reason}. Try again shortly.`,
    );
  }
  if (hadNetworkError) {
    throw new GeminiRequestError(
      "The transcription service could not be reached. Try again shortly.",
    );
  }
  throw new GeminiRequestError(
    "The transcription service could not be reached. Try again shortly.",
  );
}

export async function extractVoiceUpdate(
  input: Buffer | string,
  mimeTypeOrLanguageHint?: string,
): Promise<VoiceExtraction> {
  if (typeof input === "string") {
    return extractVoiceUpdateFromTranscript(input, mimeTypeOrLanguageHint);
  }
  const mimeType = mimeTypeOrLanguageHint || "audio/webm";
  const { text, language } = await transcribeAudioWithGroq(input, mimeType);
  return extractVoiceUpdateFromTranscript(text, language);
}

function getTranscriptExtractionPrompt(todayDate: string) {
  return `You are SiteSaathi's expert construction recording processor.
Your job:
1. TRANSLATION & TRANSCRIPTION: Translate the speech into clear, professional English in the "transcript" field. If the speaker spoke in Hindi, Malayalam, or code-switched (Hinglish/Manglish), translate the meaning accurately to English while keeping technical construction terms, materials, and quantities exact.
2. STRUCTURED EXTRACTION: Extract only clearly stated facts into "fields":
   - "material": string or null (e.g. "cement", "TMT steel", "fine sand", "red bricks")
   - "quantity": number or null (e.g. 50, 10, 500)
   - "unit": string or null (e.g. "bags", "tons", "loads", "sqft")
   - "worker_count": integer or null (e.g. 6, 12)
   - "progress": string or null (e.g. "2nd floor slab completed", "column footing finished")
   - "location": string or null (e.g. "ground floor", "kitchen", "pillar 4")
   Use null for every field that is not explicitly stated. Never guess missing speech.
3. DATE: The recording was created on site today, which is "${todayDate}". If the speaker does not explicitly state a different specific calendar date (like yesterday or a calendar date), set "occurred_on" to "${todayDate}".
4. EVENT TYPE: Choose the closest from: "material_delivery", "attendance", "work_progress", "site_observation", "other".
5. UNCERTAINTIES: Array of strings describing any unclear speech or missing details.
6. "confirmation_required": true.
7. "language": The language originally spoken (e.g. "Malayalam", "Hindi", "English", "Code-switched").

Return ONLY a JSON object matching this schema:
${JSON.stringify(responseSchema)}`;
}

export async function extractVoiceUpdateFromTranscript(
  transcript: string,
  languageHint?: string,
): Promise<VoiceExtraction> {
  const cleanTranscript = transcript.trim();
  const todayDate = new Date().toISOString().slice(0, 10);
  const userContent = languageHint
    ? `Language hint: ${languageHint}\nToday's Date: ${todayDate}\nTranscript:\n${cleanTranscript}`
    : `Today's Date: ${todayDate}\nTranscript:\n${cleanTranscript}`;

  const outputText = await requestGroqChatJson(
    [
      {
        role: "system",
        content: getTranscriptExtractionPrompt(todayDate),
      },
      { role: "user", content: userContent },
    ],
    30_000,
    "The transcription service could not be reached. Try again shortly.",
    "The AI service",
  );

  return parseVoiceExtractionText(outputText);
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

  const systemContent = `${askSiteSystemInstruction}

Return ONLY a JSON object matching this schema:
${JSON.stringify(askSiteResponseSchema)}`;

  const userContent = `SITE NAME: ${siteName}
AVAILABLE SITE RECORDS:
${eventsContext}

QUESTION: ${question}`;

  const outputText = await requestGroqChatJson(
    [
      { role: "system", content: systemContent },
      { role: "user", content: userContent },
    ],
    30_000,
    "The site memory service could not be reached. Falling back to keyword search.",
    "The AI service",
  );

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
