"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileImage,
  MapPin,
  MessageCircleQuestion,
  Mic,
  Paperclip,
  Plus,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { VoiceRecorder } from "@/components/voice-recorder";
import { CreateSiteUpdateForm } from "@/components/site-forms";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  formatEventTypeLabel,
  getEvidenceCategoryLabel,
} from "@/lib/evidence-meta";
import type { Site } from "@/lib/site-data";
import type { TimelineEvent } from "@/lib/site-data";
import type { WorkspaceVoiceCandidate } from "@/lib/site-data";
import type { EvidenceListItem } from "@/lib/evidence-meta";

interface HomeClientProps {
  selectedSite: Site | null;
  sites: Site[];
  recentEvents: TimelineEvent[];
  pendingCandidates: WorkspaceVoiceCandidate[];
  recentEvidence: EvidenceListItem[];
  todayIso: string;
  todaysEvents: TimelineEvent[];
  itemsAwaitingConfirmation: TimelineEvent[];
  siteEvidence: EvidenceListItem[];
  captureHref: string;
  askHref: string;
}

type ActivePanel = "none" | "voice" | "report";

export default function HomeClient({
  selectedSite,
  sites,
  recentEvents,
  pendingCandidates,
  todayIso,
  todaysEvents,
  itemsAwaitingConfirmation,
  siteEvidence,
  captureHref,
  askHref,
}: HomeClientProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>("none");

  function togglePanel(panel: ActivePanel) {
    setActivePanel((prev) => (prev === panel ? "none" : panel));
  }

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* ── Page header ── */}
      <header className="rounded-2xl border border-outline-variant/45 bg-surface p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-primary">
                <Building2 aria-hidden="true" size={12} />
                <span>Site Operations</span>
              </div>
              <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl lg:text-[28px]">
                {selectedSite ? selectedSite.name : "Sites & Active Projects"}
              </h1>
              <p className="mt-1 text-sm leading-6 text-muted max-w-lg hidden sm:block">
                Record voice updates, review AI-extracted transcripts, and keep
                unverified reports distinct from confirmed site records.
              </p>
            </div>

            {/* Desktop-only New Site link */}
            <Link
              className="hidden sm:inline-flex shrink-0 min-h-10 items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-low px-4 text-sm font-semibold text-foreground transition-colors hover:bg-surface-container active:scale-[0.97]"
              href="/sites/new"
            >
              <Plus aria-hidden="true" size={15} />
              New site
            </Link>
          </div>

          {/* Action bar: mobile stacked, desktop row */}
          {selectedSite ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                onClick={() => togglePanel("voice")}
                className={`inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-all shadow-sm active:scale-[0.97] ${
                  activePanel === "voice"
                    ? "bg-surface-container-high text-foreground border border-outline-variant/60"
                    : "bg-white text-[#12131a] hover:bg-primary-container"
                }`}
              >
                <Mic aria-hidden="true" size={16} />
                {activePanel === "voice" ? "Close recorder" : "Start recording"}
              </Button>
              <Button
                onClick={() => togglePanel("report")}
                className={`inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border px-5 text-sm font-semibold transition-all active:scale-[0.97] ${
                  activePanel === "report"
                    ? "border-outline-variant/80 bg-surface-container-high text-foreground"
                    : "border-outline-variant/60 bg-surface-container-low text-foreground hover:bg-surface-container"
                }`}
              >
                <Plus aria-hidden="true" size={16} />
                {activePanel === "report" ? "Cancel update" : "Add update"}
              </Button>
              <Link
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface px-4 text-sm font-semibold text-muted transition-colors hover:bg-surface-container-low hover:text-foreground active:scale-[0.97]"
                href={askHref}
              >
                <MessageCircleQuestion aria-hidden="true" size={16} />
                <span className="hidden sm:inline">Ask your site</span>
                <span className="sm:hidden">Ask</span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#12131a] shadow-sm transition-all hover:bg-primary-container active:scale-[0.97]"
                href={captureHref}
              >
                <Mic aria-hidden="true" size={16} />
                Create first site
              </Link>
              <Link
                className="sm:hidden inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-low px-4 text-sm font-semibold text-foreground transition-colors hover:bg-surface-container"
                href="/sites/new"
              >
                <Plus aria-hidden="true" size={15} />
                New site
              </Link>
            </div>
          )}

          {/* Site switcher strip */}
          {sites.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-outline-variant/35 pt-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted shrink-0">
                Switch site:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {sites.map((site) => (
                  <Link
                    className={`inline-flex min-h-8 items-center rounded-lg px-3 text-xs font-semibold transition-all ${
                      site.id === selectedSite?.id
                        ? "bg-white text-[#12131a] shadow-xs"
                        : "bg-surface-container-low text-muted hover:bg-surface-container hover:text-foreground"
                    }`}
                    href={`/?siteId=${site.id}`}
                    key={site.id}
                  >
                    {site.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ── Expandable Voice / Report panels ── */}
      <AnimatePresence mode="wait">
        {activePanel === "voice" && selectedSite && (
          <motion.div
            key="voice-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-outline-variant/45 bg-surface p-4 sm:p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Voice recording — {selectedSite.name}
                </span>
                <button
                  onClick={() => setActivePanel("none")}
                  aria-label="Close voice recorder"
                  className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-container hover:text-foreground transition-colors"
                >
                  <X aria-hidden="true" size={16} />
                </button>
              </div>
              <VoiceRecorder
                autoStart
                isInModal
                siteId={selectedSite.id}
                siteName={selectedSite.name}
              />
            </div>
          </motion.div>
        )}

        {activePanel === "report" && selectedSite && (
          <motion.div
            key="report-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-outline-variant/45 bg-surface p-4 sm:p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Daily update — {selectedSite.name}
                </span>
                <button
                  onClick={() => setActivePanel("none")}
                  aria-label="Close update form"
                  className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface-container hover:text-foreground transition-colors"
                >
                  <X aria-hidden="true" size={16} />
                </button>
              </div>
              <CreateSiteUpdateForm site={selectedSite} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 4-card KPI strip ── */}
      <section
        aria-label="Site metrics"
        className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
      >
        <KpiCard
          icon={Building2}
          label="Active Sites"
          value={sites.length}
          sub="accessible"
        />
        <KpiCard
          icon={CalendarDays}
          label="Today's Logs"
          value={todaysEvents.length}
          sub={todayIso}
        />
        <KpiCard
          icon={Clock}
          label="Needs Review"
          value={pendingCandidates.length + itemsAwaitingConfirmation.length}
          sub="voice & reported"
          accent="danger"
        />
        <KpiCard
          icon={FileImage}
          label="Evidence Files"
          value={siteEvidence.length}
          sub="recent attachments"
        />
      </section>

      {/* ── Voice-first capture hero + Today's summary ── */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,1fr)]">
        {/* Voice capture card */}
        <div className="rounded-2xl border border-outline-variant/45 bg-surface p-5 sm:p-6 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-primary">
                Voice-first capture
              </p>
              <h2 className="mt-1.5 font-display text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                {selectedSite
                  ? `Record what happened at ${selectedSite.name}`
                  : "Start your first construction site"}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-muted">
                Speak naturally in English, Malayalam, or Hindi. Audio stays in
                private evidence with an editable transcript for human review.
              </p>
            </div>
            <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-surface-container text-primary sm:flex">
              <Mic aria-hidden="true" size={20} />
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {selectedSite ? (
              <>
                <Button
                  onClick={() => togglePanel("voice")}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#12131a] shadow-sm transition-all hover:bg-primary-container active:scale-[0.97]"
                >
                  <Mic aria-hidden="true" size={16} />
                  Start recording
                </Button>
                <Button
                  onClick={() => togglePanel("report")}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-low px-4 text-sm font-semibold text-foreground transition-colors hover:bg-surface-container active:scale-[0.97]"
                >
                  <Plus aria-hidden="true" size={16} />
                  Add update
                </Button>
              </>
            ) : (
              <Link
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#12131a] shadow-sm transition-all hover:bg-primary-container active:scale-[0.97]"
                href={captureHref}
              >
                <Mic aria-hidden="true" size={16} />
                Set up a site
              </Link>
            )}
            {selectedSite && (
              <Link
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface px-4 text-sm font-semibold text-muted transition-colors hover:bg-surface-container-low hover:text-foreground active:scale-[0.97]"
                href={askHref}
              >
                <MessageCircleQuestion aria-hidden="true" size={16} />
                Ask your site
              </Link>
            )}
          </div>
        </div>

        {/* Today's summary */}
        <section className="rounded-2xl border border-outline-variant/45 bg-surface p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays
                  aria-hidden="true"
                  className="text-primary"
                  size={16}
                />
                <h2 className="text-sm font-semibold text-foreground">
                  Today&apos;s summary
                </h2>
              </div>
              <span className="font-mono text-xs text-muted">{todayIso}</span>
            </div>

            {todaysEvents.length === 0 ? (
              <p className="mt-4 text-sm leading-6 text-muted">
                No updates recorded today
                {selectedSite ? ` for ${selectedSite.name}` : ""}.
              </p>
            ) : (
              <dl className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-surface-container-low p-3">
                  <dt className="text-[11px] font-medium text-muted">Updates</dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums text-foreground">
                    {todaysEvents.length}
                  </dd>
                </div>
                <div className="rounded-xl bg-surface-container-low p-3">
                  <dt className="text-[11px] font-medium text-muted">
                    Confirmed
                  </dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums text-white">
                    {
                      todaysEvents.filter((e) => e.status === "confirmed")
                        .length
                    }
                  </dd>
                </div>
                <div className="rounded-xl bg-surface-container-low p-3">
                  <dt className="text-[11px] font-medium text-muted">
                    Reported
                  </dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums text-foreground">
                    {
                      todaysEvents.filter((e) => e.status === "reported")
                        .length
                    }
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-outline-variant/35 pt-3 text-xs text-muted">
            <span>
              {sites.length} {sites.length === 1 ? "site" : "sites"} accessible
            </span>
            {selectedSite && (
              <Link
                className="font-semibold text-primary hover:underline"
                href={`/sites/${selectedSite.id}`}
              >
                Open full site →
              </Link>
            )}
          </div>
        </section>
      </section>

      {/* ── Items awaiting confirmation ── */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-foreground">
              Items awaiting confirmation
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Voice transcripts and reported updates not yet confirmed.
            </p>
          </div>
        </div>

        {pendingCandidates.length === 0 &&
        itemsAwaitingConfirmation.length === 0 ? (
          <EmptyPanel
            icon={CheckCircle2}
            title="Nothing waiting for review"
            description="New voice recordings and unconfirmed daily updates will appear here until reviewed."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {pendingCandidates.map((candidate) => (
              <Link
                className="group flex flex-col justify-between rounded-2xl border border-outline-variant/60 bg-surface p-4 shadow-xs transition-all hover:border-white/40 hover:shadow-sm active:scale-[0.99]"
                href={`/sites/${candidate.site_id}/voice/${candidate.id}`}
                key={candidate.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">
                    {candidate.siteName} ·{" "}
                    {formatEventTypeLabel(candidate.event_type)}
                  </span>
                  <StatusBadge status="pending_review" />
                </div>
                <p className="mt-2.5 line-clamp-2 text-sm font-medium text-foreground">
                  {candidate.transcript}
                </p>
                <p className="mt-3 text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                  Review transcript →
                </p>
              </Link>
            ))}

            {itemsAwaitingConfirmation.slice(0, 4).map((event) => (
              <Link
                className="group flex flex-col justify-between rounded-2xl border border-outline-variant/45 bg-surface p-4 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm active:scale-[0.99]"
                href={`/sites/${event.site_id}#event-${event.id}`}
                key={event.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">
                    {event.siteName} · {formatEventTypeLabel(event.event_type)}
                  </span>
                  <StatusBadge status={event.status} />
                </div>
                <h3 className="mt-2.5 truncate text-sm font-semibold text-foreground">
                  {event.title}
                </h3>
                <p className="mt-1 line-clamp-1 text-xs text-muted">
                  {event.details}
                </p>
                <p className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">
                  <Clock aria-hidden="true" size={12} />
                  Needs confirmation
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ── Recent timeline + Evidence ── */}
      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Timeline */}
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">
                Recent timeline updates
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Latest site records with category and trust status separated.
              </p>
            </div>
            <Link
              className="shrink-0 text-sm font-semibold text-primary hover:underline"
              href="/timeline"
            >
              View timeline
            </Link>
          </div>

          {recentEvents.length === 0 ? (
            <EmptyPanel
              actionHref={
                selectedSite
                  ? `/sites/${selectedSite.id}/updates/new`
                  : "/sites/new"
              }
              actionLabel={selectedSite ? "Add daily update" : "Create a site"}
              description="No site updates recorded yet."
              icon={ClipboardList}
              title="No timeline updates"
            />
          ) : (
            <div className="space-y-2.5">
              {recentEvents.slice(0, 5).map((event) => (
                <Link
                  className="block rounded-2xl border border-outline-variant/45 bg-surface p-4 shadow-xs transition-all hover:border-primary/35 hover:shadow-sm active:scale-[0.995] sm:p-5"
                  href={`/sites/${event.site_id}#event-${event.id}`}
                  key={event.id}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-muted">
                        {event.siteName}
                      </span>
                      <Badge variant="outline">
                        {formatEventTypeLabel(event.event_type)}
                      </Badge>
                    </div>
                    <StatusBadge status={event.status} />
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-foreground">
                    {event.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">
                    {event.details}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                    <span>
                      Work date{" "}
                      {event.occurred_on
                        ? new Date(`${event.occurred_on}T12:00:00`).toLocaleDateString()
                        : "not stated"}
                    </span>
                    <span>By {event.authorName}</span>
                    {event.evidence.length > 0 && (
                      <span className="inline-flex items-center gap-1 font-medium text-primary">
                        <Paperclip aria-hidden="true" size={12} />
                        {event.evidence.length}{" "}
                        {event.evidence.length === 1 ? "file" : "files"}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Evidence */}
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">
                Recent evidence uploads
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Photos, audio notes, PDFs, and delivery slips.
              </p>
            </div>
            <Link
              className="shrink-0 text-sm font-semibold text-primary hover:underline"
              href={
                selectedSite
                  ? `/evidence?siteId=${selectedSite.id}`
                  : "/evidence"
              }
            >
              Open library
            </Link>
          </div>

          {siteEvidence.length === 0 ? (
            <EmptyPanel
              actionHref={
                selectedSite ? `/sites/${selectedSite.id}#evidence` : undefined
              }
              actionLabel={selectedSite ? "Upload evidence" : undefined}
              description="Photos, audio recordings, delivery slips, and documents uploaded for your sites will appear here."
              icon={FileImage}
              title="No evidence uploaded yet"
            />
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
              {siteEvidence.map((item) => {
                const isImage = item.mime_type.startsWith("image/");
                return (
                  <Link
                    className="flex items-center gap-3.5 rounded-2xl border border-outline-variant/45 bg-surface p-3.5 shadow-xs transition-all hover:border-primary/35 hover:shadow-sm active:scale-[0.99]"
                    href={`/evidence?siteId=${item.site_id}`}
                    key={item.id}
                  >
                    {isImage ? (
                      <Image
                        alt={`Evidence thumbnail: ${item.file_name}`}
                        className="size-14 shrink-0 rounded-xl bg-surface-container-low object-cover"
                        height={56}
                        src={item.signedUrl}
                        unoptimized
                        width={56}
                      />
                    ) : (
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-surface-container-low text-primary">
                        {item.category === "audio" ? (
                          <Mic aria-hidden="true" size={18} />
                        ) : (
                          <FileImage aria-hidden="true" size={18} />
                        )}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="default">
                          {getEvidenceCategoryLabel(item.category)}
                        </Badge>
                        <span className="truncate text-[11px] text-muted">
                          {item.siteName}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-foreground">
                        {item.file_name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {item.uploaderName} ·{" "}
                        {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {sites.length === 0 && (
        <EmptyPanel
          actionHref="/sites/new"
          actionLabel="Create your first site"
          description="Create a site to start recording updates, attaching evidence, and querying site history."
          icon={MapPin}
          title="Your site list is empty"
        />
      )}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  sub: string;
  accent?: "danger";
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-outline-variant/45 bg-surface p-4 shadow-xs sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted leading-4">
          {label}
        </span>
        <span
          className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
            accent === "danger"
              ? "bg-error-container text-danger"
              : "bg-surface-container text-primary"
          }`}
        >
          <Icon aria-hidden="true" size={16} />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums">
          {value}
        </span>
        <span className="truncate text-xs font-medium text-muted">{sub}</span>
      </div>
    </div>
  );
}

function EmptyPanel({
  icon: Icon,
  title,
  description,
  actionHref,
  actionLabel,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <section className="rounded-2xl border border-outline-variant/45 bg-surface p-5 sm:p-6 shadow-xs">
      <div className="flex items-start gap-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-container-low text-primary">
          <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-muted">
            {description}
          </p>
          {actionHref && actionLabel && (
            <Link
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              href={actionHref}
            >
              {actionLabel}
              <ArrowUpRight aria-hidden="true" size={14} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
