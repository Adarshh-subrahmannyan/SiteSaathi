"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Filter, Paperclip, RotateCcw, User } from "lucide-react";
import { UpdateStatusForm } from "@/components/site-forms";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatEventTypeLabel } from "@/lib/evidence-meta";
import type { TimelineEvent } from "@/lib/site-data";
import type { SiteEventStatus } from "@/lib/supabase/database.types";

function formatStatusLabel(status: SiteEventStatus | null): string {
  if (!status) return "Created";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function SiteTimeline({
  events,
  currentUserId,
  canManage = false,
  showSiteName = false,
  highlightedEventId,
}: {
  events: TimelineEvent[];
  currentUserId: string;
  canManage?: boolean;
  showSiteName?: boolean;
  highlightedEventId?: string;
}) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [authorFilter, setAuthorFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [animatedChanges, setAnimatedChanges] = useState<Record<string, number>>(
    {},
  );

  const eventTypes = useMemo(() => {
    return [...new Set(events.map((e) => e.event_type))];
  }, [events]);

  const authors = useMemo(() => {
    const map = new Map<string, string>();
    for (const event of events) {
      if (!map.has(event.created_by)) {
        map.set(event.created_by, event.authorName);
      }
    }
    return Array.from(map.entries());
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (statusFilter !== "all" && event.status !== statusFilter) {
        return false;
      }
      if (typeFilter !== "all" && event.event_type !== typeFilter) {
        return false;
      }
      if (authorFilter !== "all" && event.created_by !== authorFilter) {
        return false;
      }
      if (dateFilter && event.occurred_on !== dateFilter) {
        return false;
      }
      return true;
    });
  }, [events, statusFilter, typeFilter, authorFilter, dateFilter]);

  const hasActiveFilters =
    statusFilter !== "all" ||
    typeFilter !== "all" ||
    authorFilter !== "all" ||
    dateFilter !== "";

  function clearFilters() {
    setStatusFilter("all");
    setTypeFilter("all");
    setAuthorFilter("all");
    setDateFilter("");
  }

  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-outline-variant/45 bg-surface p-6 shadow-xs">
        <h2 className="text-sm font-semibold text-foreground">
          No updates recorded yet
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Record a voice update or add a manual daily update to start this
          site&apos;s timeline.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Timeline filters (date, event type, author, status) */}
      <search aria-label="Filter timeline updates">
        <div className="rounded-xl border border-outline-variant/45 bg-surface p-4 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
              <Filter aria-hidden="true" size={13} className="text-primary" />
              Filter updates ({filteredEvents.length} of {events.length})
            </div>
            {hasActiveFilters && (
              <Button
                className="min-h-8 px-2.5 text-xs"
                onClick={clearFilters}
                size="sm"
                variant="ghost"
              >
                <RotateCcw aria-hidden="true" size={13} />
                Clear filters
              </Button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted" htmlFor="filter-status">
                Status
              </Label>
              <Select
                className="min-h-10 text-xs sm:text-sm"
                id="filter-status"
                onChange={(e) => setStatusFilter(e.target.value)}
                value={statusFilter}
              >
                <option value="all">All statuses</option>
                <option value="reported">Reported</option>
                <option value="documented">Documented</option>
                <option value="confirmed">Confirmed</option>
                <option value="disputed">Disputed</option>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted" htmlFor="filter-type">
                Event type
              </Label>
              <Select
                className="min-h-10 text-xs sm:text-sm"
                id="filter-type"
                onChange={(e) => setTypeFilter(e.target.value)}
                value={typeFilter}
              >
                <option value="all">All categories</option>
                {eventTypes.map((t) => (
                  <option key={t} value={t}>
                    {formatEventTypeLabel(t)}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted" htmlFor="filter-author">
                Author
              </Label>
              <Select
                className="min-h-10 text-xs sm:text-sm"
                id="filter-author"
                onChange={(e) => setAuthorFilter(e.target.value)}
                value={authorFilter}
              >
                <option value="all">All authors</option>
                {authors.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted" htmlFor="filter-date">
                Work date
              </Label>
              <Input
                className="min-h-10 text-xs sm:text-sm"
                id="filter-date"
                onChange={(e) => setDateFilter(e.target.value)}
                type="date"
                value={dateFilter}
              />
            </div>
          </div>
        </div>
      </search>

      {filteredEvents.length === 0 ? (
        <div className="rounded-xl border border-outline-variant/45 bg-surface p-6 text-center shadow-xs">
          <p className="text-sm text-muted">
            No timeline updates match the active filters.
          </p>
          <Button
            className="mt-3"
            onClick={clearFilters}
            size="sm"
            variant="outline"
          >
            Reset filters
          </Button>
        </div>
      ) : (
        <ol className="space-y-4">
          {filteredEvents.map((event) => {
            const changeKey = animatedChanges[event.id];
            const isHighlighted = highlightedEventId === event.id;
            const shouldAnimate = Boolean(changeKey) || isHighlighted;
            const dotClass =
              event.status === "confirmed"
                ? "bg-white"
                : event.status === "disputed"
                  ? "border-2 border-white bg-background"
                  : event.status === "documented"
                    ? "bg-secondary"
                    : "border-2 border-outline bg-background";

            return (
              <li
                className="flex gap-3 sm:gap-4"
                id={`event-${event.id}`}
                key={event.id}
              >
                <div className="flex flex-col items-center pt-5 shrink-0 w-4">
                  <span className={`size-2.5 rounded-full shrink-0 ${dotClass}`} />
                  <div className="w-0.5 flex-1 bg-surface-container-highest mt-2 rounded-full" />
                </div>
                <div
                  className={`flex-1 min-w-0 rounded-xl border bg-surface p-5 sm:p-6 shadow-sm transition-all ${
                    isHighlighted
                      ? "border-white ring-1 ring-white/30"
                      : "border-outline-variant/45 hover:border-outline-variant"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {showSiteName && (
                        <Link
                          className="text-xs font-semibold text-primary hover:underline"
                          href={`/sites/${event.site_id}`}
                        >
                          {event.siteName}
                        </Link>
                      )}
                      <Badge variant="outline">
                        {formatEventTypeLabel(event.event_type)}
                      </Badge>
                    </div>
                    <h3 className="break-words font-display text-base font-semibold text-foreground">
                      {event.title}
                    </h3>
                  </div>

                  <StatusBadge
                    animateChange={shouldAnimate}
                    key={`${event.id}-${event.status}-${changeKey ?? "init"}`}
                    status={event.status}
                  />
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                  {event.details}
                </p>

                {event.evidence.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                      <Paperclip aria-hidden="true" size={13} />
                      {event.evidence.length}{" "}
                      {event.evidence.length === 1
                        ? "attached file"
                        : "attached files"}
                      :
                    </span>
                    {event.evidence.map((ev) => (
                      <Link
                        className="inline-flex items-center gap-1 rounded-lg border border-outline-variant/50 bg-surface-container-low px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                        href={`/api/evidence/${ev.id}`}
                        key={ev.id}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <span className="max-w-[160px] truncate">
                          {ev.file_name}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-outline-variant/35 pt-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Calendar aria-hidden="true" size={12} />
                    Work date{" "}
                    {event.occurred_on
                      ? new Date(
                          `${event.occurred_on}T12:00:00`,
                        ).toLocaleDateString()
                      : "not stated"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <User aria-hidden="true" size={12} />
                    {event.authorName}
                  </span>
                  <span>
                    Recorded {new Date(event.created_at).toLocaleString()}
                  </span>
                </div>

                {event.history.length > 0 && (
                  <details className="mt-4 border-t border-outline-variant/35 pt-3">
                    <summary className="cursor-pointer text-xs font-semibold text-muted outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary-container/70">
                      Status history ({event.history.length})
                    </summary>
                    <ol className="mt-3 space-y-3">
                      {event.history.map((entry) => (
                        <li
                          className="border-l-2 border-outline-variant/60 pl-3"
                          key={entry.id}
                        >
                          <p className="text-xs font-medium text-foreground">
                            {formatStatusLabel(entry.from_status)}{" "}
                            <span aria-hidden="true">&rarr;</span>{" "}
                            {formatStatusLabel(entry.to_status)}
                            {" · "}
                            {entry.changed_by === currentUserId
                              ? "you"
                              : "site manager"}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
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
                    onStatusChanged={(_nextStatus, ts) =>
                      setAnimatedChanges((prev) => ({
                        ...prev,
                        [event.id]: ts,
                      }))
                    }
                    siteId={event.site_id}
                    status={event.status}
                  />
                )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
