"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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
  const [isDeliverySlip, setIsDeliverySlip] = useState(false);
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

    if (
      isDeliverySlip &&
      !/(delivery|slip|challan|invoice|bill|receipt)/i.test(file.name)
    ) {
      formData.set(
        "file",
        new File([file], `delivery-slip-${file.name}`, { type: file.type }),
      );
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
        setIsDeliverySlip(false);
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
      <div className="space-y-1.5">
        <Label htmlFor="evidence-file">Photo or document</Label>
        <input
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="block min-h-11 w-full rounded-md border border-outline-variant/65 bg-surface-container-low text-sm text-muted file:mr-3 file:min-h-11 file:border-0 file:bg-elevated file:px-3 file:text-sm file:font-medium file:text-foreground"
          disabled={pending}
          id="evidence-file"
          name="file"
          required
          type="file"
        />
        <p className="text-xs leading-5 text-muted">
          JPEG, PNG, WebP, or PDF up to 12 MB. Stored privately for authorized
          site members only.
        </p>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-muted">
        <input
          checked={isDeliverySlip}
          className="size-4 accent-accent"
          disabled={pending}
          onChange={(e) => setIsDeliverySlip(e.target.checked)}
          type="checkbox"
        />
        <span>This file is a delivery slip / challan</span>
      </label>

      {events.length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor="evidence-event">Link to update (optional)</Label>
          <Select defaultValue="" disabled={pending} id="evidence-event" name="event_id">
            <option value="">No update link</option>
            {events.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </Select>
        </div>
      )}

      {error && (
        <p
          aria-live="polite"
          className="animate-fade-in rounded-md border border-danger/30 bg-danger/[0.08] p-3 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}
      {message && (
        <p
          aria-live="polite"
          className="animate-fade-in rounded-md border border-accent/25 bg-accent/[0.08] p-3 text-sm text-accent"
          role="status"
        >
          {message}
        </p>
      )}

      <Button disabled={pending} type="submit">
        <Upload aria-hidden="true" size={15} />
        {pending ? "Uploading…" : "Upload evidence"}
      </Button>
    </form>
  );
}
