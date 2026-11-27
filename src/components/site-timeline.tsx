import Link from "next/link";
import { UpdateStatusForm } from "@/components/site-forms";
import {
  getStatusLabel,
  type TimelineEvent,
} from "@/lib/site-data";
import type { SiteEventStatus } from "@/lib/supabase/database.types";

function formatStatus(status: SiteEventStatus | null): string {
  return status ? getStatusLabel(status) : "Created";
}

export function SiteTimeline({
  events,
  currentUserId,
  canManage = false,
  showSiteName = false,
}: {
  events: TimelineEvent[];
  currentUserId: string;
  canManage?: boolean;
  showSiteName?: boolean;
}) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-white/[0.07] bg-surface p-6">
        <h2 className="text-sm font-semibold text-foreground">
          No updates recorded yet
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Add a manual daily update to start this site’s timeline.
        </p>
      </div>
    );
  }

  return (
    <ol className="space-y-4">
      {events.map((event) => (
        <li
          className="rounded-lg border border-white/[0.07] bg-surface p-5 sm:p-6"
          id={event.id}
          key={event.id}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              {showSiteName && (
                <Link
                  className="text-xs font-medium text-accent hover:underline"
                  href={`/sites/${event.site_id}`}
                >
                  {event.siteName}
                </Link>
              )}
              <h3 className="mt-1 break-words text-base font-semibold text-foreground">
                {event.title}
              </h3>
            </div>
            <span className="shrink-0 rounded-full border border-white/[0.1] bg-elevated px-2.5 py-1 text-[11px] font-medium text-accent">
              {getStatusLabel(event.status)}
            </span>
          </div>

          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
            {event.details}
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/[0.07] pt-3 text-xs text-muted">
            <span>
              Work date{" "}
              {event.occurred_on
                ? new Date(`${event.occurred_on}T12:00:00`).toLocaleDateString()
                : "not stated"}
            </span>
            <span>
              Recorded {new Date(event.created_at).toLocaleString()}
            </span>
            <span>
              By {event.created_by === currentUserId ? "you" : "a site member"}
            </span>
          </div>

          {event.history.length > 0 && (
            <details className="mt-4 border-t border-white/[0.07] pt-3">
              <summary className="cursor-pointer text-xs font-medium text-muted outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent/70">
                Status history ({event.history.length})
              </summary>
              <ol className="mt-3 space-y-3">
                {event.history.map((entry) => (
                  <li
                    className="border-l border-white/[0.12] pl-3"
                    key={entry.id}
                  >
                    <p className="text-xs text-foreground">
                      {formatStatus(entry.from_status)}{" "}
                      <span aria-hidden="true">→</span>{" "}
                      {getStatusLabel(entry.to_status)}
                      {" · "}
                      {entry.changed_by === currentUserId
                        ? "you"
                        : "site manager"}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {new Date(entry.changed_at).toLocaleString()}
                      {entry.note ? ` · ${entry.note}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            </details>
          )}

          {canManage && (
            <UpdateStatusForm
              eventId={event.id}
              siteId={event.site_id}
              status={event.status}
            />
          )}
        </li>
      ))}
    </ol>
  );
}
