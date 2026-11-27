"use client";

import { useActionState, useState } from "react";
import { createSite, createSiteUpdate, changeUpdateStatus } from "@/app/sites/actions";
import type { SiteActionState } from "@/app/sites/actions";
import type { Organization, Site } from "@/lib/site-data";
import type { SiteEventStatus } from "@/lib/supabase/database.types";

const emptyState: SiteActionState = {};

function ActionMessage({ state }: { state: SiteActionState }) {
  if (!state.error) {
    return null;
  }

  return (
    <p
      aria-live="polite"
      className="rounded-md border border-danger/25 bg-danger/[0.07] p-3 text-sm leading-6 text-danger"
      role="alert"
    >
      {state.error}
    </p>
  );
}

function SubmitButton({
  pending,
  label,
}: {
  pending: boolean;
  label: string;
}) {
  return (
    <button
      className="inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] transition-colors hover:bg-[#8de2c2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
      disabled={pending}
      type="submit"
    >
      {pending ? "Saving…" : label}
    </button>
  );
}

export function CreateSiteForm({ organizations }: { organizations: Organization[] }) {
  const [state, action, pending] = useActionState(createSite, emptyState);
  const [organizationId, setOrganizationId] = useState(
    organizations[0]?.id ?? "",
  );
  const creatingOrganization = organizations.length === 0 || organizationId === "";

  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground" htmlFor="site-name">
          Site name
        </label>
        <input
          autoComplete="organization-title"
          className="min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
          id="site-name"
          maxLength={120}
          name="name"
          required
        />
      </div>

      {organizations.length > 0 && (
        <div className="space-y-2">
          <label
            className="block text-sm font-medium text-foreground"
            htmlFor="organization-id"
          >
            Organization
          </label>
          <select
            className="min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
            id="organization-id"
            name="organization_id"
            onChange={(event) => setOrganizationId(event.target.value)}
            value={organizationId}
          >
            <option value="">Create a new organization</option>
            {organizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {creatingOrganization && (
        <div className="space-y-2">
          <label
            className="block text-sm font-medium text-foreground"
            htmlFor="organization-name"
          >
            Organization name
          </label>
          <input
            autoComplete="organization"
            className="min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
            id="organization-name"
            maxLength={120}
            name="organization_name"
            required
          />
        </div>
      )}

      <ActionMessage state={state} />
      <SubmitButton label="Create site" pending={pending} />
    </form>
  );
}

export function CreateSiteUpdateForm({ site }: { site: Site }) {
  const [state, action, pending] = useActionState(
    createSiteUpdate,
    emptyState,
  );

  return (
    <form action={action} className="space-y-5">
      <input name="site_id" type="hidden" value={site.id} />
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground" htmlFor="update-title">
          Update title
        </label>
        <input
          className="min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
          id="update-title"
          maxLength={160}
          name="title"
          placeholder="For example, Foundation work completed"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground" htmlFor="occurred-on">
          Work date
        </label>
        <input
          className="min-h-11 rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
          defaultValue={new Date().toISOString().slice(0, 10)}
          id="occurred-on"
          name="occurred_on"
          required
          type="date"
        />
      </div>
      <div className="space-y-2">
        <label className="block text-sm font-medium text-foreground" htmlFor="update-details">
          What happened?
        </label>
        <textarea
          className="min-h-36 w-full resize-y rounded-md border border-white/[0.1] bg-[#111b23] px-3 py-2.5 text-sm leading-6 text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
          id="update-details"
          maxLength={5000}
          name="details"
          placeholder="Describe the work or site observation. Keep estimates or uncertainty explicit."
          required
          rows={5}
        />
      </div>
      <p className="text-xs leading-5 text-muted">
        New manual updates are saved as reported. A site manager can review the status later.
      </p>
      <ActionMessage state={state} />
      <SubmitButton label="Save update" pending={pending} />
    </form>
  );
}

export function UpdateStatusForm({
  eventId,
  siteId,
  status,
}: {
  eventId: string;
  siteId: string;
  status: SiteEventStatus;
}) {
  const [state, action, pending] = useActionState(
    changeUpdateStatus,
    emptyState,
  );

  return (
    <form action={action} className="mt-4 grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
      <input name="event_id" type="hidden" value={eventId} />
      <input name="site_id" type="hidden" value={siteId} />
      <label className="sr-only" htmlFor={`status-${eventId}`}>
        Review status
      </label>
      <select
        className="min-h-10 rounded-md border border-white/[0.1] bg-[#111b23] px-2 text-sm text-foreground outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
        defaultValue={status}
        id={`status-${eventId}`}
        name="status"
      >
        <option value="reported">Reported</option>
        <option value="documented">Documented</option>
        <option value="confirmed">Confirmed</option>
        <option value="disputed">Disputed</option>
      </select>
      <label className="sr-only" htmlFor={`note-${eventId}`}>
        Review note (required when disputing)
      </label>
      <input
        className="min-h-10 rounded-md border border-white/[0.1] bg-[#111b23] px-2 text-sm text-foreground outline-none placeholder:text-muted/70 focus:border-accent/70 focus:ring-2 focus:ring-accent/20"
        id={`note-${eventId}`}
        maxLength={1000}
        name="note"
        placeholder="Review note; required if disputed"
      />
      <button
        className="min-h-10 rounded-md border border-white/[0.1] px-3 text-sm font-medium text-foreground hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
        disabled={pending}
        type="submit"
      >
        {pending ? "Saving…" : "Update status"}
      </button>
      <div className="sm:col-span-3">
        <ActionMessage state={state} />
      </div>
    </form>
  );
}
