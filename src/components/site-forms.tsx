"use client";

import { useActionState, useEffect, useState } from "react";
import {
  changeUpdateStatus,
  createSite,
  createSiteUpdate,
  type SiteActionState,
} from "@/app/sites/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
      className="animate-fade-in rounded-md border border-danger/30 bg-danger/[0.08] p-3 text-sm leading-6 text-danger"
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
    <Button disabled={pending} type="submit">
      {pending ? "Saving…" : label}
    </Button>
  );
}

export function CreateSiteForm({
  organizations,
}: {
  organizations: Organization[];
}) {
  const [state, action, pending] = useActionState(createSite, emptyState);
  const [organizationId, setOrganizationId] = useState(
    organizations[0]?.id ?? "",
  );
  const creatingOrganization =
    organizations.length === 0 || organizationId === "";

  return (
    <form action={action} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="site-name">Site name</Label>
        <Input
          autoComplete="organization-title"
          id="site-name"
          maxLength={120}
          name="name"
          required
        />
      </div>

      {organizations.length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor="organization-id">Organization</Label>
          <Select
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
          </Select>
        </div>
      )}

      {creatingOrganization && (
        <div className="space-y-1.5">
          <Label htmlFor="organization-name">Organization name</Label>
          <Input
            autoComplete="organization"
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
      <div className="space-y-1.5">
        <Label htmlFor="update-title">Update title</Label>
        <Input
          id="update-title"
          maxLength={160}
          name="title"
          placeholder="For example, Foundation work completed"
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="occurred-on">Work date</Label>
        <Input
          className="w-auto min-w-44"
          defaultValue={new Date().toISOString().slice(0, 10)}
          id="occurred-on"
          name="occurred_on"
          required
          type="date"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="update-details">What happened?</Label>
        <Textarea
          className="min-h-36"
          id="update-details"
          maxLength={5000}
          name="details"
          placeholder="Describe the work or site observation. Keep estimates or uncertainty explicit."
          required
          rows={5}
        />
      </div>
      <p className="text-xs leading-5 text-muted">
        New manual updates are saved as reported. A site manager can review the
        status later.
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
  onStatusChanged,
}: {
  eventId: string;
  siteId: string;
  status: SiteEventStatus;
  onStatusChanged?: (nextStatus: SiteEventStatus, updatedAt: number) => void;
}) {
  const [state, action, pending] = useActionState(
    changeUpdateStatus,
    emptyState,
  );

  useEffect(() => {
    if (state.updatedStatus && state.updatedAt && onStatusChanged) {
      onStatusChanged(state.updatedStatus, state.updatedAt);
    }
  }, [state.updatedStatus, state.updatedAt, onStatusChanged]);

  return (
    <form
      action={action}
      className="mt-4 grid gap-2 border-t border-outline-variant/40 pt-3 sm:grid-cols-[160px_1fr_auto]"
    >
      <input name="event_id" type="hidden" value={eventId} />
      <input name="site_id" type="hidden" value={siteId} />
      <label className="sr-only" htmlFor={`status-${eventId}`}>
        Review status
      </label>
      <Select
        className="min-h-10"
        defaultValue={status}
        id={`status-${eventId}`}
        name="status"
      >
        <option value="reported">Reported</option>
        <option value="documented">Documented</option>
        <option value="confirmed">Confirmed</option>
        <option value="disputed">Disputed</option>
      </Select>
      <label className="sr-only" htmlFor={`note-${eventId}`}>
        Review note (required when disputing)
      </label>
      <Input
        className="min-h-10"
        id={`note-${eventId}`}
        maxLength={1000}
        name="note"
        placeholder="Review note; required if disputed"
      />
      <Button
        className="min-h-10"
        disabled={pending}
        type="submit"
        variant="secondary"
      >
        {pending ? "Saving…" : "Update status"}
      </Button>
      <div className="sm:col-span-3">
        <ActionMessage state={state} />
      </div>
    </form>
  );
}
