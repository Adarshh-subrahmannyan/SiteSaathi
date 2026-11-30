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
  onerror: (event: SpeechRecognitionErrorEventInstance) => void;
  onend: (event: Event) => void;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionErrorEventInstance extends Event {
  error?: string;
}

interface SpeechRecognitionEventInstance {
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

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mic,
  RotateCcw,
  Square,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatEventTypeLabel } from "@/lib/evidence-meta";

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

type ExtractionPreview = {
  candidateId: string;
  language?: string;
  transcript?: string;
  eventType?: string;
  uncertainties?: string[];
};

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
      const barWidth = canvas.width / BAR_COUNT - 2;
      for (let i = 0; i < BAR_COUNT; i++) {
        const value = reducedMotion
          ? 0.35
          : (data[Math.floor((i * data.length) / BAR_COUNT)] ?? 0) / 255;
        const height = Math.max(4, value * canvas.height);
        const x = i * (barWidth + 2);
        const y = (canvas.height - height) / 2;
        const alpha = 0.35 + value * 0.65;
        ctx.fillStyle = `rgba(217, 165, 116, ${alpha})`;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, height, 2);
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
        className="flex h-12 items-center justify-center gap-1"
      >
        {Array.from({ length: BAR_COUNT }, (_, i) => (
          <div
            className="w-1 rounded-sm bg-coal-text-muted/20"
            key={i}
            style={{ height: `${8 + Math.round(Math.abs(Math.sin(i * 0.6)) * 12)}px` }}
          />
        ))}
      </div>
    );
  }

  return (
    <canvas
      aria-hidden="true"
      className="h-12 w-full"
      height={48}
      ref={canvasRef}
      width={360}
    />
  );
}

function subscribeToBrowserSupport() {
  return () => {};
}

function getBrowserRecordingSupport() {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

function getSpeechRecognitionSupport() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition)
  );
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

function getRecordingMimeType(value: string): string {
  return value.split(";")[0]?.trim().toLowerCase() ?? "";
}

function getRecordingExtension(mimeType: string): string {
  if (mimeType === "audio/mp4") return "m4a";
  if (mimeType === "audio/ogg") return "ogg";
  if (mimeType === "audio/wav") return "wav";
  return "webm";
}

export function VoiceRecorder({
  siteId,
  siteName,
  autoStart = false,
}: {
  siteId: string;
  siteName?: string;
  autoStart?: boolean;
}) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const sizeLimitReachedRef = useRef(false);
  const cancelledRef = useRef(false);
  const autoStartRequestedRef = useRef(false);
  const startRecordingRef = useRef<
    ((permissionConfirmed: boolean) => Promise<void>) | null
  >(null);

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
  const [consented, setConsented] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ExtractionPreview | null>(null);
  const [localTranscription, setLocalTranscription] = useState<string>("");
  const [localTranscribing, setLocalTranscribing] = useState(false);
  const [speechLang, setSpeechLang] = useState<"en-IN" | "hi-IN" | "ml-IN">("en-IN");
  const speechRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalTranscriptRef = useRef<string>("");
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
      speechRecognitionRef.current?.stop();
      speechRecognitionRef.current = null;
      cleanupAudioGraph();
    };
  }, []);

  async function uploadRecording(
    blob: Blob,
    mimeType: string,
    recognizedTranscript?: { transcript: string; language: string },
  ) {
    setPhase("processing");
    setError("");
    setPreview(null);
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
      if (recognizedTranscript) {
        formData.append("transcript", recognizedTranscript.transcript);
        formData.append("language", recognizedTranscript.language);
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

  function initSpeechRecognition() {
    const SpeechRecognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = speechLang;
    return recognition;
  }

  async function startLocalTranscription() {
    if (!autoStart && !consented) {
      setError(
        "Confirm that you have permission to record and process this audio.",
      );
      return;
    }
    const recognition = initSpeechRecognition();
    if (!recognition) {
      setError("Browser speech recognition is not supported.");
      return;
    }
    setError("");
    finalTranscriptRef.current = "";
    setLocalTranscription("");
    setLocalTranscribing(true);
    speechRecognitionRef.current = recognition;

    recognition.onresult = (event: SpeechRecognitionEventInstance) => {
      let final = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript + " ";
        } else {
          interim += transcript;
        }
      }
      if (final) {
        finalTranscriptRef.current += final;
      }
      setLocalTranscription((finalTranscriptRef.current + interim).trimStart());
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventInstance) => {
      setLocalTranscribing(false);
      if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
        setError(
          "Microphone or speech recognition permission was denied. Allow access and retry.",
        );
      } else if (event?.error === "no-speech") {
        setError("No speech was detected. Try speaking again.");
      }
    };

    recognition.onend = () => {
      setLocalTranscribing(false);
    };

    try {
      recognition.start();
    } catch {
      setLocalTranscribing(false);
      setError("Unable to start browser speech recognition. Please try again.");
    }
  }

  function stopLocalTranscription() {
    const recognition = speechRecognitionRef.current;
    if (recognition) {
      recognition.stop();
      speechRecognitionRef.current = null;
    }
    setLocalTranscribing(false);
  }

  function useLocalTranscript() {
    const transcript = localTranscription.trim();
    if (!transcript) {
      setError("Speak something first before sending to Gemini.");
      return;
    }
    stopLocalTranscription();
    setLocalTranscription("");
    const audio = lastRecordingRef.current ?? {
      blob: createSilentWavBlob(),
      mimeType: "audio/wav",
    };
    void uploadRecording(audio.blob, audio.mimeType, {
      transcript,
      language: speechLang,
    });
  }

  async function startRecording(permissionConfirmed = false) {
    setError("");
    setPreview(null);
    setElapsedSeconds(0);
    sizeLimitReachedRef.current = false;
    cancelledRef.current = false;
    chunksRef.current = [];

    if (!supported) {
      setError("This browser does not support microphone recording.");
      setPhase("error");
      return;
    }
    if (!consented && !permissionConfirmed) {
      setError(
        "Confirm that you have permission to record and process this audio.",
      );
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
        cleanupAudioGraph();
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
        void uploadRecording(blob, recordingType);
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

  useEffect(() => {
    startRecordingRef.current = startRecording;
  });

  useEffect(() => {
    if (!autoStart || autoStartRequestedRef.current) return;
    autoStartRequestedRef.current = true;
    void startRecordingRef.current?.(true);
  }, [autoStart]);

  function stopAndProcess() {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      cancelledRef.current = false;
      recorder.stop();
    }
  }

  function cancelRecording() {
    const recorder = recorderRef.current;
    cancelledRef.current = true;
    if (recorder?.state === "recording") {
      recorder.stop();
    } else {
      cleanupAudioGraph();
      setPhase("idle");
      setElapsedSeconds(0);
    }
  }

  function resetRecorder() {
    setError("");
    setPreview(null);
    setElapsedSeconds(0);
    setPhase("idle");
  }

  const isRecording = phase === "recording";
  const isProcessing = phase === "processing";

  return (
    <section className="space-y-5 rounded-lg border border-coal-border bg-coal-surface p-5 sm:p-7 shadow-xl shadow-black/20">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-coal-text">
            Record site update{siteName ? ` · ${siteName}` : ""}
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-coal-text-muted">
            Record up to 3 minutes. Audio stays in private site evidence and is
            transcribed into editable candidate fields.
          </p>
        </div>
        <Badge
          variant={
            isRecording ? "danger" : isProcessing ? "outline" : "outline"
          }
          className={
            isRecording
              ? "border-red-500/50 bg-red-500/[0.08] text-red-400"
              : isProcessing
                ? "border-sand-main/50 bg-sand-main/[0.08] text-sand-main"
                : "border-coal-border text-coal-text-muted"
          }
        >
          {isRecording
            ? "Recording live"
            : isProcessing
              ? "Processing audio"
              : phase === "success"
                ? "Ready for review"
                : "Ready"}
        </Badge>
      </div>

      {!autoStart && (
        <label className="flex items-start gap-3 rounded-lg border border-coal-border bg-coal-bg p-3.5 text-sm leading-6 text-coal-text-muted">
          <input
            checked={consented}
            className="mt-1 size-4 shrink-0 accent-sand-main"
            disabled={isRecording || isProcessing}
            onChange={(event) => {
              setConsented(event.target.checked);
              if (event.target.checked) setError("");
            }}
            type="checkbox"
          />
          <span>
            I have permission to record this audio and submit it for
            transcription. I understand extracted values require human review.
          </span>
        </label>
      )}

      {!supported && (
        <p className="rounded-lg border border-sand-light/30 bg-sand-light/[0.08] p-3 text-sm text-sand-light">
          Microphone recording is not supported in this browser. Use a current
          browser over HTTPS.
        </p>
      )}

      {/* Unified state transition area (idle -> recording -> processing -> success / error) */}
      <AnimatePresence mode="wait">
        {phase === "success" && preview ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 rounded-lg border border-sand-main/30 bg-coal-bg p-4 sm:p-5 shadow-sm shadow-sand-main/10"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0, y: 8 }}
            key="success-panel"
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-sand-main">
                <CheckCircle2 aria-hidden="true" size={17} />
                Transcript ready for human review
              </div>
              <StatusBadge status="pending_review" />
            </div>

            {preview.transcript && (
              <blockquote className="rounded-lg border border-coal-border bg-coal-muted p-3.5 text-sm leading-6 text-coal-text">
                {preview.transcript}
              </blockquote>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs text-coal-text-muted">
              {preview.eventType && (
                <Badge variant="outline">
                  {formatEventTypeLabel(preview.eventType)}
                </Badge>
              )}
              {preview.language && <span>Language: {preview.language}</span>}
              {preview.uncertainties && preview.uncertainties.length > 0 && (
                <span className="inline-flex items-center gap-1 text-sand-light">
                  <AlertTriangle aria-hidden="true" size={12} />
                  {preview.uncertainties.length} item
                  {preview.uncertainties.length === 1 ? "" : "s"} flagged for review
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild className="bg-sand-main text-[#171C1B] hover:bg-sand-light shadow-lg shadow-black/20">
                <Link href={`/sites/${siteId}/voice/${preview.candidateId}`}>
                  Review transcript &amp; fields
                  <ArrowRight aria-hidden="true" size={15} />
                </Link>
              </Button>
              <Button onClick={resetRecorder} variant="outline" className="text-coal-text hover:text-sand-main">
                <RotateCcw aria-hidden="true" size={15} />
                Record another
              </Button>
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
            {/* Waveform & live indicator */}
            <div className="overflow-hidden rounded-lg border border-coal-border bg-coal-bg px-4 py-3 shadow-sm shadow-black/10">
              <Waveform active={isRecording} analyser={analyser} />

              {isRecording && (
                <div className="mt-2 flex items-center justify-between border-t border-coal-border pt-2">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="animate-record-pulse inline-block size-2.5 rounded-full bg-sand-main"
                    />
                    <span className="text-xs font-medium text-coal-text">
                      Microphone live
                    </span>
                  </div>
                  <span
                    aria-live="polite"
                    className="text-xs font-semibold tabular-nums text-coal-text-muted"
                  >
                    {Math.floor(elapsedSeconds / 60)}:
                    {String(elapsedSeconds % 60).padStart(2, "0")} / 3:00
                  </span>
                </div>
              )}

              {isProcessing && (
                <div
                  aria-live="polite"
                  className="mt-2 space-y-2 border-t border-coal-border pt-2.5"
                  role="status"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-sand-main">
                    <Loader2
                      aria-hidden="true"
                      className="motion-safe:animate-spin"
                      size={14}
                    />
                    Saving private audio and extracting candidate fields…
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-coal-muted">
                    <motion.div
                      animate={{ width: ["15%", "88%"] }}
                      className="h-full rounded-full bg-sand-main"
                      transition={{ duration: 3.5, ease: "easeOut" }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Action controls */}
            <div className="flex flex-col items-center justify-center gap-5 py-6">
              {!isRecording ? (
                <div className="flex flex-col items-center justify-center gap-4">
                  <div className="relative flex items-center justify-center">
                    <Button
                      disabled={
                        !supported || (!autoStart && !consented) || isProcessing || localTranscribing
                      }
                      onClick={() => void startRecording()}
                      className="size-20 rounded-full border border-[#e6bb91] bg-[#d9a574] text-[#171c1b] shadow-[0_0_20px_rgba(217,165,116,0.32)] transition-all hover:bg-[#e6bb91] active:scale-95 flex flex-col items-center justify-center gap-1.5 focus-visible:outline-[#d9a574] disabled:cursor-not-allowed disabled:opacity-100 disabled:border-[#d9a574]/70 disabled:bg-[#493b2e] disabled:text-[#f3c38e] sm:size-24"
                    >
                      <Mic aria-hidden="true" size={24} />
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        {phase === "error" ? "Try again" : "Record"}
                      </span>
                    </Button>
                    {!supported && (
                      <span className="absolute -top-3 -right-3 inline-flex items-center gap-1 rounded-full border border-sand-light/30 bg-sand-light/[0.1] px-2 py-0.5 text-[10px] text-sand-light">
                        <span className="w-1 h-1 rounded-full bg-sand-light animate-record-pulse" />
                        Not supported
                      </span>
                    )}
                  </div>

                  {speechSupported && !localTranscribing && !localTranscription && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <select
                        aria-label="Browser speech recognition language"
                        className="h-9 rounded-md border border-coal-border bg-coal-bg px-2.5 text-xs text-coal-text focus:border-sand-main focus:outline-none"
                        disabled={isProcessing}
                        onChange={(event) =>
                          setSpeechLang(event.target.value as "en-IN" | "hi-IN" | "ml-IN")
                        }
                        value={speechLang}
                      >
                        <option value="en-IN">English (India)</option>
                        <option value="hi-IN">Hindi (hi-IN)</option>
                        <option value="ml-IN">Malayalam (ml-IN)</option>
                      </select>
                      <Button
                        disabled={(!autoStart && !consented) || isProcessing}
                        onClick={() => void startLocalTranscription()}
                        type="button"
                        variant="outline"
                        className="h-9 border-coal-border text-xs text-coal-text hover:border-sand-main/60 hover:text-sand-main"
                      >
                        <Mic aria-hidden="true" size={14} />
                        Browser speech + Gemini
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Button
                    onClick={stopAndProcess}
                    className="w-full min-h-14 bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/40 transition-all active:scale-95 flex items-center justify-center gap-3 border-none rounded-full text-base font-semibold"
                  >
                    <Square aria-hidden="true" size={20} />
                    Stop and process
                  </Button>
                  <Button
                    onClick={cancelRecording}
                    variant="outline"
                    className="w-full min-h-14 border-coal-border text-coal-text hover:bg-coal-muted hover:text-sand-main transition-colors flex items-center justify-center gap-3 rounded-full text-base font-semibold"
                  >
                    <X aria-hidden="true" size={18} />
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p
          aria-live="polite"
          className="animate-fade-in rounded-lg border border-red-500/30 bg-red-500/[0.08] p-3 text-sm leading-6 text-red-400 shadow-sm shadow-red-500/10"
          role="alert"
        >
          {error}
        </p>
      )}

      {error && speechSupported && !localTranscribing && !localTranscription && (
        <div
          className="rounded-lg border border-sand-main/30 bg-coal-bg p-4 shadow-sm shadow-sand-main/10"
        >
          <p className="text-sm leading-6 text-coal-text-muted mb-3">
            Cloud audio transcription failed. You can dictate with browser
            speech recognition and let Gemini convert it into structured fields.
          </p>
          <Button
            onClick={() => void startLocalTranscription()}
            className="w-full min-h-11 bg-sand-main text-[#171C1B] hover:bg-sand-light shadow-lg shadow-black/20 transition-colors flex items-center justify-center gap-2"
          >
            <Mic aria-hidden="true" size={16} />
            Use browser speech + Gemini
          </Button>
        </div>
      )}

      {localTranscribing && (
        <div className="rounded-lg border border-sand-main/30 bg-coal-bg p-4 shadow-sm shadow-sand-main/10">
          <p className="text-sm leading-6 text-coal-text-muted mb-3">
            Listening ({speechLang})… speak now.
          </p>
          <blockquote className="rounded-lg border border-coal-border bg-coal-muted p-3.5 text-sm leading-6 text-coal-text">
            {localTranscription || "…"}
          </blockquote>
          <div className="flex flex-wrap gap-2 mt-3">
            <Button
              onClick={stopLocalTranscription}
              variant="outline"
              className="text-coal-text hover:text-sand-main"
            >
              <X aria-hidden="true" size={16} />
              Stop listening
            </Button>
            {localTranscription.trim() && (
              <Button
                disabled={isProcessing}
                onClick={useLocalTranscript}
                className="bg-sand-main text-[#171C1B] hover:bg-sand-light shadow-lg shadow-black/20"
              >
                <CheckCircle2 aria-hidden="true" size={16} />
                Structure with Gemini
              </Button>
            )}
          </div>
        </div>
      )}

      {!localTranscribing && localTranscription && !preview && (
        <div className="rounded-lg border border-sand-main/30 bg-coal-bg p-4 shadow-sm shadow-sand-main/10">
          <p className="text-sm leading-6 text-coal-text-muted mb-3">
            Recognized speech (ready to structure with Gemini):
          </p>
          <blockquote className="rounded-lg border border-coal-border bg-coal-muted p-3.5 text-sm leading-6 text-coal-text">
            {localTranscription}
          </blockquote>
          <div className="flex flex-wrap gap-2 mt-3">
            <Button
              disabled={isProcessing}
              onClick={useLocalTranscript}
              className="bg-sand-main text-[#171C1B] hover:bg-sand-light shadow-lg shadow-black/20"
            >
              <CheckCircle2 aria-hidden="true" size={16} />
              Structure with Gemini
            </Button>
            <Button
              disabled={isProcessing}
              onClick={() => {
                setLocalTranscription("");
                setError("");
              }}
              variant="outline"
              className="text-coal-text hover:text-sand-main"
            >
              <X aria-hidden="true" size={16} />
              Discard
            </Button>
          </div>
        </div>
      )}

      <p className="text-xs leading-5 text-coal-text-muted">
        Audio is limited to 12 MB. Do not record people without permission.
      </p>
    </section>
  );
}
