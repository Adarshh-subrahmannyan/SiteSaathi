"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

const maxBytes = 12 * 1024 * 1024;
const maxDurationSeconds = 180;
const recordMimeTypes = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
];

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

export function VoiceRecorder({ siteId }: { siteId: string }) {
  const router = useRouter();
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const sizeLimitReachedRef = useRef(false);
  const [recording, setRecording] = useState(false);
  const supported = useSyncExternalStore(
    subscribeToBrowserSupport,
    getBrowserRecordingSupport,
    () => false,
  );
  const [uploading, setUploading] = useState(false);
  const [consented, setConsented] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;
      if (recorder?.state === "recording") {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.onerror = null;
        recorder.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);

  async function uploadRecording(blob: Blob, mimeType: string) {
    setUploading(true);
    setError("");
    setMessage("");
    try {
      const formData = new FormData();
      formData.append(
        "audio",
        new File(
          [blob],
          `site-recording.${getRecordingExtension(mimeType)}`,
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
        router.push(`/sites/${siteId}/voice/${result.candidateId}`);
        router.refresh();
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
    } catch {
      setError("The recording could not be processed because the server is unavailable.");
    } finally {
      setUploading(false);
    }
  }

  async function startRecording() {
    setError("");
    setMessage("");
    setElapsedSeconds(0);
    sizeLimitReachedRef.current = false;
    chunksRef.current = [];

    if (!supported) {
      setError("This browser does not support microphone recording.");
      return;
    }
    if (!consented) {
      setError("Confirm that you have permission to record and process this audio.");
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
      const mimeType = recordMimeTypes.find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      if (!mimeType) {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setError("This browser’s recording format is not supported.");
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
        setError("The microphone recording failed. Check permission and try again.");
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        setRecording(false);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        if (sizeLimitReachedRef.current) {
          setError("This recording exceeded the 12 MB limit. Record a shorter clip.");
          return;
        }

        const recordingType = getRecordingMimeType(recorder.mimeType);
        const blob = new Blob(chunksRef.current, { type: recordingType });
        if (blob.size === 0) {
          setError("No audio was captured. Please try recording again.");
          return;
        }
        void uploadRecording(blob, recordingType);
      };

      recorder.start(1000);
      setRecording(true);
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
      if (recordingError instanceof DOMException) {
        if (recordingError.name === "NotAllowedError") {
          setError("Microphone permission was denied. Allow microphone access and retry.");
        } else if (recordingError.name === "NotFoundError") {
          setError("No microphone was found on this device.");
        } else {
          setError("Unable to start the microphone. Check its settings and retry.");
        }
      } else {
        throw recordingError;
      }
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      recorder.stop();
    }
  }

  return (
    <section className="space-y-5 rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-7">
      <div>
        <h2 className="text-base font-semibold text-foreground">Record a site update</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Record up to 3 minutes. The original audio stays in private site
          evidence and is sent to Google Gemini for transcription and candidate
          extraction.
        </p>
      </div>

      <label className="flex items-start gap-3 rounded-md border border-white/[0.08] bg-elevated p-3 text-sm leading-6 text-muted">
        <input
          checked={consented}
          className="mt-1 accent-accent"
          disabled={recording || uploading}
          onChange={(event) => setConsented(event.target.checked)}
          type="checkbox"
        />
        <span>
          I have permission to record this audio and submit it to Google Gemini
          for transcription. I understand the extracted details will require my
          review.
        </span>
      </label>

      {!supported && (
        <p className="text-sm text-warning">
          Microphone recording is not supported in this browser. Use a current
          browser over HTTPS.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] hover:bg-[#8de2c2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!supported || !consented || uploading}
            onClick={() => void startRecording()}
            type="button"
          >
            Start recording
          </button>
        ) : (
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
            onClick={stopRecording}
            type="button"
          >
            Stop and process
          </button>
        )}
        {recording && (
          <span aria-live="polite" className="text-sm tabular-nums text-muted">
            Recording · {Math.floor(elapsedSeconds / 60)}:
            {String(elapsedSeconds % 60).padStart(2, "0")}
          </span>
        )}
        {uploading && (
          <span aria-live="polite" className="text-sm text-muted" role="status">
            Saving audio and preparing a candidate for review…
          </span>
        )}
      </div>

      {error && (
        <p
          aria-live="polite"
          className="rounded-md border border-danger/25 bg-danger/[0.07] p-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {error}
        </p>
      )}
      {message && (
        <p aria-live="polite" className="text-sm text-accent" role="status">
          {message}
        </p>
      )}
      <p className="text-xs leading-5 text-muted">
        Audio is limited to 12 MB. Do not record people without permission.
      </p>
    </section>
  );
}
