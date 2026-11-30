"use client";

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: SpeechRecognitionEventInstance) => void;
  onerror: (event: Event) => void;
  onend: (event: Event) => void;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionEventInstance extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListInstance;
}

interface SpeechRecognitionResultListInstance {
  [index: number]: SpeechRecognitionResultInstance;
  length: number;
}

interface SpeechRecognitionResultInstance {
  [index: number]: SpeechRecognitionAlternativeInstance;
  isFinal: boolean;
  length: number;
}

interface SpeechRecognitionAlternativeInstance {
  transcript: string;
  confidence: number;
}

interface ExtractedFieldsPreview {
  material?: string | null;
  quantity?: number | null;
  unit?: string | null;
  worker_count?: number | null;
  progress?: string | null;
  location?: string | null;
}

interface ExtractionPreview {
  candidateId: string;
  language?: string;
  transcript?: string;
  eventType?: string;
  occurredOn?: string;
  fields?: ExtractedFieldsPreview;
  uncertainties?: string[];
}

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatEventTypeLabel } from "@/lib/evidence-meta";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const SPEECH_LANGUAGES = [
  { code: "en-IN", label: "English (India)", short: "English" },
  { code: "ml-IN", label: "മലയാളം (Malayalam)", short: "Malayalam" },
  { code: "hi-IN", label: "हिन्दी (Hindi)", short: "Hindi" },
] as const;

const maxBytes = 12 * 1024 * 1024;
const maxDurationSeconds = 180;
const recordMimeTypes = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
];
const BAR_COUNT = 32;

type RecorderPhase = "idle" | "recording" | "processing" | "success" | "error";

function subscribeToBrowserSupport() {
  return () => {};
}

function getBrowserRecordingSupport() {
  if (typeof window === "undefined") return false;
  const hasMediaDevices = Boolean(
    typeof MediaRecorder !== "undefined" && navigator.mediaDevices?.getUserMedia,
  );
  const hasSpeech = Boolean(
    window.SpeechRecognition || window.webkitSpeechRecognition,
  );
  return hasMediaDevices || hasSpeech;
}

function getSpeechRecognitionSupport() {
  return Boolean(
    typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition),
  );
}

function getRecordingMimeType(value: string): string {
  return value.split(";")[0]?.trim().toLowerCase() ?? "";
}

function getRecordingExtension(mimeType: string): string {
  if (mimeType === "audio/mp4") return "m4a";
  if (mimeType === "audio/ogg") return "ogg";
  if (mimeType === "audio/wav") return "wav";
  return "webm";
}

function createSilentWavBlob(): Blob {
  const buffer = new ArrayBuffer(44 + 1600);
  const view = new DataView(buffer);
  const writeStr = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + 1600, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, 1600, true);
  return new Blob([buffer], { type: "audio/wav" });
}

function Waveform({
  analyser,
  active,
}: {
  analyser: AnalyserNode | null;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analyser || !active) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const data = new Uint8Array(analyser.frequencyBinCount);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    function draw() {
      if (!analyser || !ctx || !canvas) return;
      analyser.getByteFrequencyData(data);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = Math.max(3, canvas.width / BAR_COUNT - 3);
      for (let i = 0; i < BAR_COUNT; i++) {
        const value = reducedMotion
          ? 0.35
          : (data[Math.floor((i * data.length) / BAR_COUNT)] ?? 0) / 255;
        const height = Math.max(6, value * canvas.height * 0.88);
        const x = i * (barWidth + 3);
        const y = (canvas.height - height) / 2;
        const alpha = Math.min(1, 0.45 + value * 0.65);
        ctx.fillStyle = `rgba(232, 184, 109, ${alpha})`;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, height, 3);
        ctx.fill();
      }
      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(draw);
      }
    }

    draw();
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [analyser, active]);

  if (!active) {
    return (
      <div
        aria-hidden="true"
        className="flex h-14 items-center justify-between gap-1 w-full px-2"
      >
        {Array.from({ length: BAR_COUNT }, (_, i) => {
          const mid = BAR_COUNT / 2;
          const factor = 1 - Math.abs(i - mid) / mid;
          const height = Math.max(5, Math.round(factor * 26 + 4));
          return (
            <div
              className="w-1 rounded-full bg-outline-variant/50"
              key={i}
              style={{ height: `${height}px` }}
            />
          );
        })}
      </div>
    );
  }

  return (
    <canvas
      aria-hidden="true"
      className="h-14 w-full"
      height={56}
      ref={canvasRef}
      width={360}
    />
  );
}

export function VoiceRecorder({
  siteId,
  siteName,
  autoStart = false,
  isInModal = false,
}: {
  siteId: string;
  siteName?: string;
  autoStart?: boolean;
  isInModal?: boolean;
}) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const sizeLimitReachedRef = useRef(false);
  const cancelledRef = useRef(false);
  const autoStartRequestedRef = useRef(false);
  const startRecordingRef = useRef<(() => Promise<void>) | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const supported = useSyncExternalStore(
    subscribeToBrowserSupport,
    getBrowserRecordingSupport,
    () => false,
  );
  const speechSupported = useSyncExternalStore(
    subscribeToBrowserSupport,
    getSpeechRecognitionSupport,
    () => false,
  );
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en-IN");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ExtractionPreview | null>(null);
  const [localTranscription, setLocalTranscription] = useState<string>("");
  const [localTranscribing, setLocalTranscribing] = useState(false);
  const speechRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalTranscriptRef = useRef<string>("");
  const interimTranscriptRef = useRef<string>("");
  const isRecordingRef = useRef(false);
  const lastRecordingRef = useRef<{ blob: Blob; mimeType: string } | null>(null);

  function cleanupAudioGraph() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void audioCtxRef.current?.close();
    audioCtxRef.current = null;
    setAnalyser(null);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;
      if (recorder?.state === "recording") {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.onerror = null;
        recorder.stop();
      }
      cleanupAudioGraph();
      stopLocalTranscription();
    };
  }, []);

  async function uploadRecording(
    blob: Blob,
    mimeType: string,
    opts?: { transcript?: string; language?: string },
  ) {
    setPhase("processing");
    setError("");
    try {
      const formData = new FormData();
      formData.append(
        "audio",
        new File(
          [blob],
          `site-update.${getRecordingExtension(mimeType)}`,
          { type: mimeType },
        ),
      );
      if (opts?.transcript) {
        formData.append("transcript", opts.transcript);
      }
      if (opts?.language) {
        formData.append("language", opts.language);
      }

      const response = await fetch(`/api/sites/${siteId}/voice`, {
        method: "POST",
        body: formData,
      });
      const result: unknown = await response.json();
      if (
        typeof result === "object" &&
        result !== null &&
        "candidateId" in result &&
        typeof result.candidateId === "string" &&
        response.ok
      ) {
        const previewData =
          "preview" in result &&
          typeof result.preview === "object" &&
          result.preview !== null
            ? (result.preview as Record<string, unknown>)
            : null;

        setPreview({
          candidateId: result.candidateId,
          language:
            previewData && typeof previewData.language === "string"
              ? previewData.language
              : undefined,
          transcript:
            previewData && typeof previewData.transcript === "string"
              ? previewData.transcript
              : undefined,
          eventType:
            previewData && typeof previewData.eventType === "string"
              ? previewData.eventType
              : undefined,
          occurredOn:
            previewData && typeof previewData.occurredOn === "string"
              ? previewData.occurredOn
              : undefined,
          fields:
            previewData &&
            typeof previewData.fields === "object" &&
            previewData.fields !== null
              ? (previewData.fields as ExtractedFieldsPreview)
              : undefined,
          uncertainties:
            previewData && Array.isArray(previewData.uncertainties)
              ? previewData.uncertainties.filter(
                  (u): u is string => typeof u === "string",
                )
              : undefined,
        });
        setPhase("success");
        return;
      }

      if (
        typeof result === "object" &&
        result !== null &&
        "error" in result &&
        typeof result.error === "string"
      ) {
        setError(result.error);
      } else {
        setError("The recording could not be processed. Please try again.");
      }
      setPhase("error");
    } catch {
      setError(
        "The recording could not be processed because the server is unavailable.",
      );
      setPhase("error");
    }
  }

  function initSpeechRecognition(lang = selectedLanguage) {
    if (typeof window === "undefined") return null;
    const SpeechRecognitionClass =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognitionClass) return null;
    try {
      const recognition = new SpeechRecognitionClass();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;
      return recognition;
    } catch {
      return null;
    }
  }

  function startLocalTranscription(lang = selectedLanguage) {
    const recognition = initSpeechRecognition(lang);
    if (!recognition) {
      setLocalTranscribing(false);
      return;
    }
    setLocalTranscription("");
    finalTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    setLocalTranscribing(true);
    speechRecognitionRef.current = recognition;

    recognition.onresult = (event: SpeechRecognitionEventInstance) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const item = event.results[i];
        if (!item || !item[0]) continue;
        const transcript = item[0].transcript;
        if (item.isFinal) {
          finalChunk += transcript + " ";
        } else {
          interimChunk += transcript;
        }
      }
      if (finalChunk) {
        finalTranscriptRef.current = (
          finalTranscriptRef.current +
          " " +
          finalChunk
        ).trim();
      }
      interimTranscriptRef.current = interimChunk.trim();
      const combined = [finalTranscriptRef.current, interimTranscriptRef.current]
        .filter(Boolean)
        .join(" ");
      setLocalTranscription(combined);
    };

    recognition.onerror = (event: Event) => {
      const err = (event as { error?: string }).error;
      if (err === "no-speech") return;
      if (err === "not-allowed") {
        setLocalTranscribing(false);
      }
    };

    recognition.onend = () => {
      if (isRecordingRef.current) {
        try {
          recognition.start();
        } catch {
          // already active or stopping
        }
      } else {
        setLocalTranscribing(false);
      }
    };

    try {
      recognition.start();
    } catch {
      setLocalTranscribing(false);
    }
  }

  function stopLocalTranscription() {
    const recognition = speechRecognitionRef.current;
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
      speechRecognitionRef.current = null;
    }
    setLocalTranscribing(false);
  }

  async function startRecording() {
    setError("");
    setPreview(null);
    setElapsedSeconds(0);
    sizeLimitReachedRef.current = false;
    cancelledRef.current = false;
    chunksRef.current = [];
    isRecordingRef.current = true;
    finalTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    setLocalTranscription("");

    if (!supported) {
      setError("This browser does not support microphone recording or speech recognition.");
      setPhase("error");
      return;
    }

    // Launch browser speech recognition immediately as primary model
    if (speechSupported) {
      startLocalTranscription(selectedLanguage);
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      if (speechSupported) {
        setPhase("recording");
        intervalRef.current = setInterval(() => {
          setElapsedSeconds((seconds) => {
            const next = seconds + 1;
            if (next >= maxDurationSeconds) {
              stopAndProcess();
            }
            return next;
          });
        }, 1000);
        return;
      }
      setError("Microphone recording requires HTTPS or localhost in modern browsers.");
      setPhase("error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const node = audioCtx.createAnalyser();
      node.fftSize = 128;
      node.smoothingTimeConstant = 0.75;
      audioCtx.createMediaStreamSource(stream).connect(node);
      setAnalyser(node);

      const mimeType = recordMimeTypes.find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      if (!mimeType) {
        cleanupAudioGraph();
        setError("This browser's recording format is not supported.");
        setPhase("error");
        return;
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size === 0) return;
        chunksRef.current.push(event.data);
        const totalBytes = chunksRef.current.reduce(
          (total, chunk) => total + chunk.size,
          0,
        );
        if (totalBytes > maxBytes) {
          sizeLimitReachedRef.current = true;
          if (recorder.state === "recording") recorder.stop();
        }
      };
      recorder.onerror = () => {
        cleanupAudioGraph();
        setError(
          "The microphone recording failed. Check permission and try again.",
        );
        setPhase("error");
      };
      recorder.onstop = () => {
        isRecordingRef.current = false;
        cleanupAudioGraph();
        stopLocalTranscription();
        if (cancelledRef.current) {
          chunksRef.current = [];
          setElapsedSeconds(0);
          setPhase("idle");
          return;
        }
        if (sizeLimitReachedRef.current) {
          setError(
            "This recording exceeded the 12 MB limit. Record a shorter clip.",
          );
          setPhase("error");
          return;
        }

        const recordingType = getRecordingMimeType(recorder.mimeType);
        const blob = new Blob(chunksRef.current, { type: recordingType });
        if (blob.size === 0) {
          setError("No audio was captured. Please try recording again.");
          setPhase("error");
          return;
        }
        lastRecordingRef.current = { blob, mimeType: recordingType };

        const recognizedText = (
          finalTranscriptRef.current +
          " " +
          interimTranscriptRef.current
        ).trim() || localTranscription.trim();

        // Browser speech recognition transcript is the primary model!
        void uploadRecording(blob, recordingType, {
          transcript: recognizedText || undefined,
          language: selectedLanguage,
        });
      };

      recorder.start(1000);
      setPhase("recording");
      intervalRef.current = setInterval(() => {
        setElapsedSeconds((seconds) => {
          const next = seconds + 1;
          if (next >= maxDurationSeconds && recorder.state === "recording") {
            recorder.stop();
          }
          return next;
        });
      }, 1000);
    } catch (recordingError) {
      isRecordingRef.current = false;
      stopLocalTranscription();
      cleanupAudioGraph();
      setPhase("error");
      if (recordingError instanceof DOMException) {
        if (recordingError.name === "NotAllowedError") {
          setError(
            "Microphone permission was denied. Allow microphone access and retry.",
          );
        } else if (recordingError.name === "NotFoundError") {
          setError("No microphone was found on this device.");
        } else {
          setError(
            "Unable to start the microphone. Check its settings and retry.",
          );
        }
      } else {
        setError("Unable to start the microphone. Please try again.");
      }
    }
  }

  function stopAndProcess() {
    isRecordingRef.current = false;
    stopLocalTranscription();
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      cancelledRef.current = false;
      recorder.stop();
    } else {
      const recognizedText = (
        finalTranscriptRef.current +
        " " +
        interimTranscriptRef.current
      ).trim() || localTranscription.trim();
      const audio = lastRecordingRef.current ?? {
        blob: createSilentWavBlob(),
        mimeType: "audio/wav",
      };
      void uploadRecording(audio.blob, audio.mimeType, {
        transcript: recognizedText || undefined,
        language: selectedLanguage,
      });
    }
  }

  function cancelRecording() {
    isRecordingRef.current = false;
    cancelledRef.current = true;
    stopLocalTranscription();
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      recorder.stop();
    } else {
      cleanupAudioGraph();
      setPhase("idle");
      setElapsedSeconds(0);
    }
    setLocalTranscription("");
    finalTranscriptRef.current = "";
    interimTranscriptRef.current = "";
  }

  function resetRecorder() {
    isRecordingRef.current = false;
    stopLocalTranscription();
    setError("");
    setPreview(null);
    setElapsedSeconds(0);
    setPhase("idle");
    setLocalTranscription("");
    finalTranscriptRef.current = "";
    interimTranscriptRef.current = "";
  }

  startRecordingRef.current = startRecording;

  useEffect(() => {
    if (!autoStart || autoStartRequestedRef.current) return;
    autoStartRequestedRef.current = true;
    void startRecordingRef.current?.();
  }, [autoStart]);

  const isRecording = phase === "recording";
  const isProcessing = phase === "processing";

  return (
    <div
      className={cn(
        "space-y-4",
        !isInModal &&
          "rounded-2xl border border-outline-variant/45 bg-surface-container-low/70 p-5 sm:p-6 shadow-sm",
      )}
    >
      {/* Header if standalone (not in modal) */}
      {!isInModal && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/30 pb-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Record site update{siteName ? ` · ${siteName}` : ""}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Audio is stored in private evidence and prepared for human review.
            </p>
          </div>
          <Badge
            variant={
              isRecording
                ? "danger"
                : isProcessing
                  ? "warning"
                  : phase === "success"
                    ? "accent"
                    : "default"
            }
          >
            {isRecording
              ? "Recording live"
              : isProcessing
                ? "Processing audio"
                : phase === "success"
                  ? "Ready for review"
                  : "Ready to record"}
          </Badge>
        </div>
      )}

      {/* Permission warning if microphone unsupported */}
      {!supported && (
        <p className="rounded-lg border border-danger/30 bg-error-container/20 p-3 text-xs text-danger">
          Microphone recording is not supported in this browser. Please use a modern browser over HTTPS.
        </p>
      )}



      <AnimatePresence mode="wait">
        {phase === "success" && preview ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 rounded-xl border border-outline-variant/50 bg-surface-container/60 p-4 sm:p-5 shadow-xs"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0, y: 8 }}
            key="success-panel"
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <CheckCircle2 aria-hidden="true" size={17} className="text-[#72D6B0]" />
                Transcript ready for human review
              </div>
              <StatusBadge status="pending_review" />
            </div>

            {preview.transcript && (
              <blockquote className="rounded-lg border border-outline-variant/40 bg-surface-container-highest/60 p-3 text-sm leading-relaxed text-foreground">
                &ldquo;{preview.transcript}&rdquo;
              </blockquote>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              {preview.eventType && (
                <Badge variant="info">
                  {formatEventTypeLabel(preview.eventType)}
                </Badge>
              )}
              {preview.occurredOn && (
                <span className="rounded-md border border-white/10 bg-[#252630] px-2 py-0.5 text-[11px] font-medium text-foreground">
                  Date: {preview.occurredOn}
                </span>
              )}
              {preview.language && <span>Language: {preview.language}</span>}
              {preview.uncertainties && preview.uncertainties.length > 0 && (
                <span className="inline-flex items-center gap-1 text-warning">
                  <AlertTriangle aria-hidden="true" size={12} />
                  {preview.uncertainties.length} item{preview.uncertainties.length === 1 ? "" : "s"} flagged for review
                </span>
              )}
            </div>

            {preview.fields &&
              (preview.fields.material ||
                preview.fields.quantity !== null && preview.fields.quantity !== undefined ||
                preview.fields.worker_count !== null && preview.fields.worker_count !== undefined ||
                preview.fields.progress ||
                preview.fields.location) && (
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/10 bg-[#1a1b22] p-3 text-xs">
                  {preview.fields.material && (
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-muted">
                        Material
                      </span>
                      <span className="font-medium text-foreground">
                        {preview.fields.material}
                        {preview.fields.quantity !== null &&
                        preview.fields.quantity !== undefined
                          ? ` (${preview.fields.quantity}${preview.fields.unit ? ` ${preview.fields.unit}` : ""})`
                          : ""}
                      </span>
                    </div>
                  )}
                  {!preview.fields.material &&
                    preview.fields.quantity !== null &&
                    preview.fields.quantity !== undefined && (
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-muted">
                          Quantity
                        </span>
                        <span className="font-medium text-foreground">
                          {preview.fields.quantity}
                          {preview.fields.unit ? ` ${preview.fields.unit}` : ""}
                        </span>
                      </div>
                    )}
                  {preview.fields.worker_count !== null &&
                    preview.fields.worker_count !== undefined && (
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-muted">
                          Workers
                        </span>
                        <span className="font-medium text-foreground">
                          {preview.fields.worker_count}
                        </span>
                      </div>
                    )}
                  {preview.fields.location && (
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-muted">
                        Location
                      </span>
                      <span className="font-medium text-foreground">
                        {preview.fields.location}
                      </span>
                    </div>
                  )}
                  {preview.fields.progress && (
                    <div className="col-span-2">
                      <span className="block text-[10px] uppercase tracking-wider text-muted">
                        Work / Progress
                      </span>
                      <span className="font-medium text-foreground">
                        {preview.fields.progress}
                      </span>
                    </div>
                  )}
                </div>
              )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild className="flex-1 min-h-11">
                <Link href={`/sites/${siteId}/voice/${preview.candidateId}`}>
                  Review transcript &amp; fields
                  <ArrowRight aria-hidden="true" size={15} />
                </Link>
              </Button>
              <Button onClick={resetRecorder} variant="outline" className="min-h-11">
                <RotateCcw aria-hidden="true" size={15} />
                Record another
              </Button>
            </div>
          </motion.div>
        ) : isProcessing ? (
          <motion.div
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center gap-4 py-8 text-center"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="processing-panel"
            transition={{ duration: 0.2 }}
          >
            <div className="relative flex size-14 items-center justify-center rounded-full bg-surface-container-high border border-outline-variant/60">
              <Loader2 className="size-7 text-[#d9a574] animate-spin" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                Saving &amp; transcribing recording…
              </h3>
              <p className="text-xs text-muted max-w-xs">
                Saving audio to private evidence and creating review candidate.
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            animate={{ opacity: 1 }}
            className="space-y-4"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="capture-panel"
            transition={{ duration: 0.16 }}
          >
            {/* Language & Engine Selection */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-outline-variant/30 bg-surface-container-low/40 px-3 py-2">
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <Sparkles size={13} className="text-[#d9a574]" />
                <span className="font-medium text-foreground text-[11px]">Primary Engine:</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-md">
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  Browser Speech
                </span>
              </div>
              <div className="flex items-center gap-1">
                {SPEECH_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    disabled={isRecording || isProcessing}
                    onClick={() => setSelectedLanguage(lang.code)}
                    className={cn(
                      "px-2.5 py-1 text-[11px] font-medium rounded-md transition-all cursor-pointer",
                      selectedLanguage === lang.code
                        ? "bg-[#d9a574]/25 border border-[#d9a574]/60 text-[#f5caa1] shadow-xs"
                        : "bg-[#252630] border border-white/10 text-muted hover:text-foreground hover:bg-[#323440]",
                      (isRecording || isProcessing) && "opacity-60 cursor-not-allowed",
                    )}
                  >
                    {lang.short}
                  </button>
                ))}
              </div>
            </div>

            {/* Visualizer & Timer Area */}
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest/80 p-4 shadow-inner">
              {/* Digital Timer with pulsing Live Pill */}
              <div className="flex items-center gap-2.5">
                {isRecording ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/40 bg-error-container/40 px-2.5 py-0.5 text-[11px] font-semibold text-danger">
                    <span className="size-2 rounded-full bg-danger animate-record-pulse" />
                    Recording
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/60 bg-surface-container-high px-2.5 py-0.5 text-[11px] font-medium text-muted">
                    <span className="size-2 rounded-full bg-muted/60" />
                    Standby
                  </span>
                )}
                <span className="text-2xl font-bold font-mono tracking-wider tabular-nums text-foreground">
                  {Math.floor(elapsedSeconds / 60)}:{String(elapsedSeconds % 60).padStart(2, "0")}
                </span>
                <span className="text-xs font-medium text-muted">/ 3:00</span>
              </div>

              {/* Waveform Canvas */}
              <div className="w-full">
                <Waveform active={isRecording} analyser={analyser} />
              </div>

              {/* Status footer line */}
              <div className="flex w-full items-center justify-between border-t border-outline-variant/30 pt-2 text-[11px] text-muted">
                <span className="flex items-center gap-1.5">
                  <Mic size={12} className={isRecording ? "text-danger animate-pulse" : "text-muted"} />
                  {isRecording ? "Microphone & Speech Recognition active" : "Ready to capture"}
                </span>
                <span>Max 12 MB · 3 min</span>
              </div>

              {/* Live dictation preview text while recording or if transcribed */}
              {(isRecording || localTranscription) && (
                <div
                  aria-live="polite"
                  className="w-full space-y-1.5 rounded-xl border border-white/15 bg-[#1b1c24] p-3 text-left shadow-sm"
                  role="status"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1.5 font-medium text-emerald-400">
                      {localTranscribing ? (
                        <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                      ) : (
                        <span className="size-2 rounded-full bg-muted/60" />
                      )}
                      Browser Speech Recognition ({SPEECH_LANGUAGES.find((l) => l.code === selectedLanguage)?.short || "Active"})
                    </span>
                    <span className="text-[10px] text-muted font-medium">
                      {localTranscribing ? "Transcribing live" : "Main model"}
                    </span>
                  </div>
                  <p className="text-xs text-foreground font-medium leading-relaxed min-h-[2rem]">
                    {localTranscription ? (
                      localTranscription
                    ) : (
                      <span className="text-muted/60 italic">Listening… speak clearly now.</span>
                    )}
                  </p>
                </div>
              )}
            </div>

            {/* Controls */}
            {isRecording ? (
              <div className="flex w-full items-center gap-3 pt-1">
                <Button
                  onClick={stopAndProcess}
                  className="flex-1 min-h-12 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm shadow-md shadow-red-600/30 flex items-center justify-center gap-2 border-none active:scale-[0.98]"
                >
                  <Square aria-hidden="true" size={16} className="fill-current" />
                  Stop and process
                </Button>
                <Button
                  onClick={cancelRecording}
                  variant="secondary"
                  className="min-h-12 px-6 rounded-xl border border-white/25 bg-[#292a34] text-white font-medium hover:bg-[#353744] hover:border-white/40 active:scale-[0.98] flex items-center justify-center gap-2 shadow-xs"
                >
                  <X aria-hidden="true" size={16} />
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-3">
                <div className="relative flex items-center justify-center">
                  <Button
                    disabled={!supported || isProcessing}
                    onClick={() => void startRecording()}
                    className="relative size-24 rounded-full bg-gradient-to-b from-[#f3c89c] to-[#d9a574] text-[#171c1b] font-bold shadow-xl shadow-black/40 hover:scale-105 active:scale-95 transition-all flex flex-col items-center justify-center gap-1 border-2 border-[#fff0d4] disabled:opacity-40"
                  >
                    <Mic aria-hidden="true" size={28} className="text-[#171c1b]" />
                    <span className="text-[12px] font-bold uppercase tracking-wider text-[#171c1b]">
                      {phase === "error" ? "Retry" : "Record"}
                    </span>
                  </Button>
                </div>
                <span className="text-xs text-muted font-medium">
                  {phase === "error" ? "Tap to retry recording" : "Tap button to begin recording"}
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p
          aria-live="polite"
          className="animate-fade-in rounded-lg border border-danger/40 bg-error-container/20 p-3 text-xs leading-5 text-danger shadow-xs"
          role="alert"
        >
          {error}
        </p>
      )}

      <p className="text-[11px] leading-relaxed text-muted/80 text-center">
        Audio is stored in private evidence · Live transcription powered by your browser.
      </p>
    </div>
  );
}
