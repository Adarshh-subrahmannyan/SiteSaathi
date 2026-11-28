"use client";

import { useActionState } from "react";
import { AlertTriangle, Check, FileEdit, ShieldAlert } from "lucide-react";
import {
  reviewVoiceCandidate,
  type VoiceReviewState,
} from "@/app/voice/actions";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatEventTypeLabel } from "@/lib/evidence-meta";
import type { VoiceCandidate } from "@/lib/site-data";
import {
  extractedFieldsSchema,
  type ExtractedFields,
} from "@/lib/voice-contract";

const initialState: VoiceReviewState = {};
const fieldLabels: Record<keyof ExtractedFields, string> = {
  material: "Material",
  quantity: "Quantity",
  unit: "Unit",
  worker_count: "Worker count",
  progress: "Progress",
  location: "Location",
};

function displayField(
  fields: ExtractedFields,
  key: keyof ExtractedFields,
): string {
  const value = fields[key];
  return value === null ? "" : String(value);
}

export function VoiceCandidateReview({
  candidate,
  siteName,
}: {
  candidate: VoiceCandidate;
  siteName: string;
}) {
  const [state, action, pending] = useActionState(
    reviewVoiceCandidate,
    initialState,
  );
  const parsedFields = extractedFieldsSchema.safeParse(
    candidate.extracted_fields,
  );
  if (!parsedFields.success) {
    return (
      <p
        className="rounded-md border border-danger/30 bg-danger/[0.08] p-4 text-sm leading-6 text-danger"
        role="alert"
      >
        Candidate fields failed validation. Do not confirm this record; ask for
        a new recording.
      </p>
    );
  }
  const fields = parsedFields.data;

  return (
    <form action={action} className="space-y-6">
      <input name="candidate_id" type="hidden" value={candidate.id} />
      <input name="site_id" type="hidden" value={candidate.site_id} />

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              Original transcript
            </h2>
            <Badge variant="outline">
              {formatEventTypeLabel(candidate.event_type)}
            </Badge>
          </div>
          <StatusBadge status="pending_review" />
        </div>
        <p className="text-xs text-muted">
          Preserved as received from audio; any edits below are saved alongside
          this source transcript.
        </p>
        <blockquote className="whitespace-pre-wrap rounded-md border border-outline-variant/45 bg-surface-container-low p-4 text-sm leading-7 text-foreground">
          {candidate.transcript}
        </blockquote>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted">
            Detected language: {candidate.language ?? "not identified"}
          </span>
          <span className="font-medium text-warning">
            Unconfirmed AI suggestion — review before confirming
          </span>
        </div>
      </section>

      {candidate.uncertainties.length > 0 && (
        <section className="rounded-md border border-warning/25 bg-warning/[0.06] p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle
              aria-hidden="true"
              className="text-warning"
              size={16}
            />
            <h2 className="text-sm font-semibold text-warning">
              Missing or uncertain information
            </h2>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted">
            {candidate.uncertainties.map((uncertainty, index) => (
              <li key={`${index}-${uncertainty}`}>{uncertainty}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-start gap-2.5">
          <FileEdit
            aria-hidden="true"
            className="mt-0.5 text-accent"
            size={16}
          />
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Review and edit extracted fields
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              Every AI-suggested field remains editable until a person explicitly
              confirms or saves it.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`transcript-${candidate.id}`}>
            Corrected transcript
          </Label>
          <Textarea
            className="min-h-32"
            defaultValue={candidate.transcript}
            id={`transcript-${candidate.id}`}
            maxLength={20000}
            name="transcript"
            required
            rows={4}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`title-${candidate.id}`}>Update title</Label>
            <Input
              defaultValue={`${formatEventTypeLabel(candidate.event_type)} update`}
              id={`title-${candidate.id}`}
              maxLength={160}
              name="title"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`occurred-${candidate.id}`}>
              Work date (leave blank if not stated)
            </Label>
            <Input
              defaultValue={candidate.occurred_on ?? ""}
              id={`occurred-${candidate.id}`}
              name="occurred_on"
              type="date"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`details-${candidate.id}`}>Update details</Label>
          <Textarea
            defaultValue={candidate.transcript}
            id={`details-${candidate.id}`}
            maxLength={5000}
            name="details"
            required
            rows={3}
          />
        </div>

        <fieldset className="space-y-3 rounded-md border border-outline-variant/45 bg-surface-container-low p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-muted">
            Candidate fields · {formatEventTypeLabel(candidate.event_type)}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(fieldLabels) as Array<keyof ExtractedFields>).map(
              (key) => (
                <div className="space-y-1.5" key={key}>
                  <Label
                    className="text-xs text-muted"
                    htmlFor={`${key}-${candidate.id}`}
                  >
                    {fieldLabels[key]}
                  </Label>
                  <Input
                    className="min-h-10"
                    defaultValue={displayField(fields, key)}
                    id={`${key}-${candidate.id}`}
                    maxLength={key === "progress" ? 1000 : 200}
                    min="0"
                    name={key}
                    step={key === "quantity" ? "any" : "1"}
                    type={
                      key === "quantity" || key === "worker_count"
                        ? "number"
                        : "text"
                    }
                  />
                </div>
              ),
            )}
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <Label htmlFor={`review-note-${candidate.id}`}>
            Review note (required to dispute)
          </Label>
          <Textarea
            className="min-h-20"
            id={`review-note-${candidate.id}`}
            maxLength={1000}
            name="note"
            placeholder="Explain any mismatch or correction if disputing this entry"
            rows={2}
          />
        </div>
      </section>

      {state.error && (
        <p
          aria-live="polite"
          className="animate-fade-in rounded-md border border-danger/30 bg-danger/[0.08] p-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-outline-variant/45 pt-5">
        <Button
          disabled={pending}
          name="decision"
          type="submit"
          value="confirm"
        >
          <Check aria-hidden="true" size={16} />
          Confirm reviewed update
        </Button>
        <Button
          disabled={pending}
          name="decision"
          type="submit"
          value="save_reported"
          variant="outline"
        >
          Save as reported
        </Button>
        <Button
          disabled={pending}
          name="decision"
          type="submit"
          value="dispute"
          variant="danger-outline"
        >
          <ShieldAlert aria-hidden="true" size={16} />
          Mark disputed
        </Button>
        {pending && (
          <span
            aria-live="polite"
            className="self-center text-sm text-muted"
            role="status"
          >
            Saving review for {siteName}…
          </span>
        )}
      </div>
    </form>
  );
}
