"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { SiteEvent } from "@/lib/site-data";

const maxBytes = 12 * 1024 * 1024;
const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export function EvidenceUploader({
  siteId,
  events,
}: {
  siteId: string;
  events: SiteEvent[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose an image or PDF to upload.");
      return;
    }
    if (file.size > maxBytes || !allowedTypes.includes(file.type)) {
      setError("Choose a JPEG, PNG, WebP image, or PDF up to 12 MB.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch(`/api/sites/${siteId}/evidence`, {
        method: "POST",
        body: formData,
      });
      const result: unknown = await response.json();
      if (
        typeof result !== "object" ||
        result === null ||
        !("error" in result && typeof result.error === "string")
      ) {
        if (!response.ok) {
          setError("Evidence upload failed. Please try again.");
          return;
        }
        form.reset();
        setMessage("Evidence uploaded to this private site library.");
        router.refresh();
        return;
      }

      setError(result.error);
    } catch {
      setError("Evidence upload failed because the server could not be reached.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="space-y-2">
        <label
          className="block text-sm font-medium text-foreground"
          htmlFor="evidence-file"
        >
          Photo or document
        </label>
        <input
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="block min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] text-sm text-muted file:mr-3 file:min-h-11 file:border-0 file:bg-elevated file:px-3 file:text-sm file:font-medium file:text-foreground"
          disabled={pending}
          id="evidence-file"
          name="file"
          required
          type="file"
        />
        <p className="text-xs leading-5 text-muted">
          JPEG, PNG, WebP, or PDF. Maximum 12 MB. Evidence is stored privately
          and visible only to authorized site members.
        </p>
      </div>

      {events.length > 0 && (
        <div className="space-y-2">
          <label
            className="block text-sm font-medium text-foreground"
            htmlFor="evidence-event"
          >
            Link to update (optional)
          </label>
          <select
            className="min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
            defaultValue=""
            disabled={pending}
            id="evidence-event"
            name="event_id"
          >
            <option value="">No update link</option>
            {events.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <p
          aria-live="polite"
          className="rounded-md border border-danger/25 bg-danger/[0.07] p-3 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}
      {message && (
        <p
          aria-live="polite"
          className="rounded-md border border-accent/20 bg-accent/[0.07] p-3 text-sm text-accent"
          role="status"
        >
          {message}
        </p>
      )}
      <button
        className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] hover:bg-[#8de2c2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
        disabled={pending}
        type="submit"
      >
        {pending ? "Uploading…" : "Upload evidence"}
      </button>
    </form>
  );
}
