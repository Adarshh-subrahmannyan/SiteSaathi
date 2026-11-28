"use client";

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
        ctx.fillStyle = `rgba(114,214,176,${alpha})`;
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
            className="w-1 rounded-sm bg-white/10"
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

function getRecordingMimeType(value: string): string {
  return value.split(";")[0]?.trim().toLowerCase() ?? "";
}

function getRecordingExtension(mimeType: string): string {
  if (mimeType === "audio/mp4") return "m4a";
  if (mimeType === "audio/ogg") return "ogg";
  return "webm";
}

export function VoiceRecorder({
  siteId,
  siteName,
}: {
  siteId: string;
  siteName?: string;
}) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const sizeLimitReachedRef = useRef(false);
  const cancelledRef = useRef(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const supported = useSyncExternalStore(
    subscribeToBrowserSupport,
    getBrowserRecordingSupport,
    () => false,
  );
  const [consented, setConsented] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ExtractionPreview | null>(null);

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
    };
  }, []);

  async function uploadRecording(blob: Blob, mimeType: string) {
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

  async function startRecording() {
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
    if (!consented) {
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
    <section className="space-y-5 rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Record site update{siteName ? ` · ${siteName}` : ""}
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-muted">
            Record up to 3 minutes. Audio stays in private site evidence and is
            transcribed into editable candidate fields.
          </p>
        </div>
        <Badge variant={isRecording ? "danger" : isProcessing ? "info" : "outline"}>
          {isRecording
            ? "Recording live"
            : isProcessing
              ? "Processing audio"
              : phase === "success"
                ? "Ready for review"
                : "Ready"}
        </Badge>
      </div>

      <label className="flex items-start gap-3 rounded-md border border-outline-variant/45 bg-elevated p-3.5 text-sm leading-6 text-muted">
        <input
          checked={consented}
          className="mt-1 size-4 shrink-0 accent-accent"
          disabled={isRecording || isProcessing}
          onChange={(event) => {
            setConsented(event.target.checked);
            if (event.target.checked) setError("");
          }}
          type="checkbox"
        />
        <span>
          I have permission to record this audio and submit it to Google Gemini
          for transcription. I understand extracted values require human review.
        </span>
      </label>

      {!supported && (
        <p className="rounded-md border border-warning/30 bg-warning/[0.08] p-3 text-sm text-warning">
          Microphone recording is not supported in this browser. Use a current
          browser over HTTPS.
        </p>
      )}

      {/* Unified state transition area (idle -> recording -> processing -> success / error) */}
      <AnimatePresence mode="wait">
        {phase === "success" && preview ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 rounded-lg border border-accent/30 bg-surface-container-low p-4 sm:p-5"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0, y: 8 }}
            key="success-panel"
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-accent">
                <CheckCircle2 aria-hidden="true" size={17} />
                Transcript ready for human review
              </div>
              <StatusBadge status="pending_review" />
            </div>

            {preview.transcript && (
              <blockquote className="rounded-md border border-outline-variant/45 bg-surface p-3.5 text-sm leading-6 text-foreground">
                {preview.transcript}
              </blockquote>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              {preview.eventType && (
                <Badge variant="outline">
                  {formatEventTypeLabel(preview.eventType)}
                </Badge>
              )}
              {preview.language && <span>Language: {preview.language}</span>}
              {preview.uncertainties && preview.uncertainties.length > 0 && (
                <span className="inline-flex items-center gap-1 text-warning">
                  <AlertTriangle aria-hidden="true" size={12} />
                  {preview.uncertainties.length} item
                  {preview.uncertainties.length === 1 ? "" : "s"} flagged for review
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild>
                <Link href={`/sites/${siteId}/voice/${preview.candidateId}`}>
                  Review transcript &amp; fields
                  <ArrowRight aria-hidden="true" size={15} />
                </Link>
              </Button>
              <Button onClick={resetRecorder} variant="outline">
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
            <div className="overflow-hidden rounded-md border border-outline-variant/45 bg-elevated px-4 py-3">
              <Waveform active={isRecording} analyser={analyser} />

              {isRecording && (
                <div className="mt-2 flex items-center justify-between border-t border-outline-variant/40 pt-2">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="animate-record-pulse inline-block size-2.5 rounded-full bg-danger"
                    />
                    <span className="text-xs font-medium text-foreground">
                      Microphone live
                    </span>
                  </div>
                  <span
                    aria-live="polite"
                    className="text-xs font-semibold tabular-nums text-muted"
                  >
                    {Math.floor(elapsedSeconds / 60)}:
                    {String(elapsedSeconds % 60).padStart(2, "0")} / 3:00
                  </span>
                </div>
              )}

              {isProcessing && (
                <div
                  aria-live="polite"
                  className="mt-2 space-y-2 border-t border-outline-variant/40 pt-2.5"
                  role="status"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-info">
                    <Loader2
                      aria-hidden="true"
                      className="motion-safe:animate-spin"
                      size={14}
                    />
                    Saving private audio and extracting candidate fields…
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <motion.div
                      animate={{ width: ["15%", "88%"] }}
                      className="h-full rounded-full bg-info"
                      transition={{ duration: 3.5, ease: "easeOut" }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Action controls */}
            <div className="flex flex-wrap items-center gap-3">
              {!isRecording ? (
                <Button
                  disabled={!supported || !consented || isProcessing}
                  onClick={() => void startRecording()}
                >
                  <Mic aria-hidden="true" size={16} />
                  {phase === "error" ? "Try recording again" : "Start recording"}
                </Button>
              ) : (
                <>
                  <Button onClick={stopAndProcess} variant="danger">
                    <Square aria-hidden="true" size={14} />
                    Stop and process
                  </Button>
                  <Button onClick={cancelRecording} variant="outline">
                    <X aria-hidden="true" size={15} />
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
          className="animate-fade-in rounded-md border border-danger/30 bg-danger/[0.08] p-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {error}
        </p>
      )}

      <p className="text-xs leading-5 text-muted">
        Audio is limited to 12 MB. Do not record people without permission.
      </p>
    </section>
  );
}
