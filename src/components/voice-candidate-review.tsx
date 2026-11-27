"use client";

import { useActionState } from "react";
import {
  reviewVoiceCandidate,
  type VoiceReviewState,
} from "@/app/voice/actions";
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
      <p className="rounded-md border border-danger/25 bg-danger/[0.07] p-4 text-sm leading-6 text-danger" role="alert">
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
        <div>
          <h2 className="text-sm font-semibold text-foreground">Original transcript</h2>
          <p className="mt-1 text-xs text-muted">
            Preserved as received from audio; corrections below are stored separately.
          </p>
        </div>
        <blockquote className="whitespace-pre-wrap rounded-md border border-white/[0.08] bg-[#111b23] p-4 text-sm leading-7 text-foreground">
          {candidate.transcript}
        </blockquote>
        <p className="text-xs text-muted">
          Detected language: {candidate.language ?? "not identified"}
        </p>
        <p className="text-xs font-medium text-warning">
          This is an unconfirmed candidate. Review every field before saving.
        </p>
      </section>

      {candidate.uncertainties.length > 0 && (
        <section className="rounded-md border border-warning/20 bg-warning/[0.06] p-4">
          <h2 className="text-sm font-semibold text-warning">
            Needs attention
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted">
            {candidate.uncertainties.map((uncertainty, index) => (
              <li key={`${index}-${uncertainty}`}>{uncertainty}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Review and edit candidate
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            AI values are suggestions only. Check each field against the
            recording before confirming.
          </p>
        </div>
        <div className="space-y-2">
          <label
            className="block text-sm font-medium text-foreground"
            htmlFor={`transcript-${candidate.id}`}
          >
            Corrected transcript
          </label>
          <textarea
            className="min-h-32 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 py-2.5 text-sm leading-6 text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
            defaultValue={candidate.transcript}
            id={`transcript-${candidate.id}`}
            maxLength={20000}
            name="transcript"
            required
            rows={4}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              className="block text-sm font-medium text-foreground"
              htmlFor={`title-${candidate.id}`}
            >
              Update title
            </label>
            <input
              className="min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
              defaultValue="Voice update"
              id={`title-${candidate.id}`}
              maxLength={160}
              name="title"
              required
            />
          </div>
          <div className="space-y-2">
            <label
              className="block text-sm font-medium text-foreground"
              htmlFor={`occurred-${candidate.id}`}
            >
              Work date (leave blank if not stated)
            </label>
            <input
              className="min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
              defaultValue={candidate.occurred_on ?? ""}
              id={`occurred-${candidate.id}`}
              name="occurred_on"
              type="date"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label
            className="block text-sm font-medium text-foreground"
            htmlFor={`details-${candidate.id}`}
          >
            Update details
          </label>
          <textarea
            className="min-h-24 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 py-2.5 text-sm leading-6 text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
            defaultValue={candidate.transcript}
            id={`details-${candidate.id}`}
            maxLength={5000}
            name="details"
            required
            rows={3}
          />
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground">
            Candidate fields · {candidate.event_type.replaceAll("_", " ")}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(fieldLabels) as Array<keyof ExtractedFields>).map(
              (key) => (
                <div className="space-y-1.5" key={key}>
                  <label
                    className="block text-xs font-medium text-muted"
                    htmlFor={`${key}-${candidate.id}`}
                  >
                    {fieldLabels[key]}
                  </label>
                  <input
                    className="min-h-10 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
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

        <div className="space-y-2">
          <label
            className="block text-sm font-medium text-foreground"
            htmlFor={`review-note-${candidate.id}`}
          >
            Review note (required to dispute)
          </label>
          <textarea
            className="min-h-20 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 py-2.5 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
            id={`review-note-${candidate.id}`}
            maxLength={1000}
            name="note"
            rows={2}
          />
        </div>
      </section>

      {state.error && (
        <p
          aria-live="polite"
          className="rounded-md border border-danger/25 bg-danger/[0.07] p-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-white/[0.07] pt-5">
        <button
          className="min-h-11 rounded-md border border-white/[0.12] px-4 text-sm font-semibold text-foreground hover:bg-white/[0.05] disabled:opacity-50"
          disabled={pending}
          name="decision"
          type="submit"
          value="save_reported"
        >
          Save as reported
        </button>
        <button
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] hover:bg-[#8de2c2] disabled:opacity-50"
          disabled={pending}
          name="decision"
          type="submit"
          value="confirm"
        >
          Confirm reviewed update
        </button>
        <button
          className="min-h-11 rounded-md border border-danger/30 px-4 text-sm font-semibold text-danger hover:bg-danger/[0.07] disabled:opacity-50"
          disabled={pending}
          name="decision"
          type="submit"
          value="dispute"
        >
          Mark disputed
        </button>
        {pending && (
          <span aria-live="polite" className="self-center text-sm text-muted" role="status">
            Saving review for {siteName}…
          </span>
        )}
      </div>
    </form>
  );
}
