"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck,
  FileText,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageCircleQuestion,
  Search,
  Sparkles,
} from "lucide-react";
import { askSiteAction, type AskFormState } from "@/app/sites/[siteId]/ask/actions";
import type { SiteEventStatus } from "@/lib/supabase/database.types";
import type { GroundedSource } from "@/lib/ask-contract";

function StatusBadge({ status }: { status: SiteEventStatus }) {
  switch (status) {
    case "confirmed":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#72D6B0]/10 px-2 py-0.5 text-xs font-semibold text-[#72D6B0]">
          <CheckCircle2 size={12} />
          Confirmed
        </span>
      );
    case "disputed":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#E47D7D]/10 px-2 py-0.5 text-xs font-semibold text-[#E47D7D]">
          <AlertCircle size={12} />
          Disputed
        </span>
      );
    case "documented":
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#7FB7E8]/10 px-2 py-0.5 text-xs font-semibold text-[#7FB7E8]">
          <FileCheck size={12} />
          Documented
        </span>
      );
    case "reported":
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded bg-[#E8B86D]/10 px-2 py-0.5 text-xs font-semibold text-[#E8B86D]">
          <Clock size={12} />
          Reported
        </span>
      );
  }
}

function SourceCard({
  source,
  siteId,
}: {
  source: GroundedSource;
  siteId: string;
}) {
  return (
    <li className="rounded-lg border border-white/[0.08] bg-surface p-4 transition-colors hover:border-white/[0.14]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={source.status} />
            <span className="text-xs font-medium text-muted">
              {source.event_type.replaceAll("_", " ")}
            </span>
            {source.occurred_on && (
              <span className="flex items-center gap-1 text-xs text-muted">
                <Calendar size={12} />
                {source.occurred_on}
              </span>
            )}
          </div>
          <h4 className="mt-2 text-sm font-semibold text-foreground">
            {source.title}
          </h4>
          <p className="mt-1 line-clamp-3 text-xs leading-5 text-muted">
            {source.details}
          </p>
        </div>
        <Link
          className="inline-flex items-center gap-1 rounded border border-white/[0.1] px-2.5 py-1 text-xs font-medium text-muted hover:border-white/[0.2] hover:text-foreground"
          href={`/sites/${siteId}#event-${source.event_id}`}
        >
          View update
          <ArrowRight size={12} />
        </Link>
      </div>

      {source.linkedEvidence && source.linkedEvidence.length > 0 && (
        <div className="mt-3 border-t border-white/[0.06] pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Linked Evidence
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {source.linkedEvidence.map((ev) => {
              const isImage = ev.mime_type.startsWith("image/");
              return (
                <div
                  className="flex items-center gap-2 rounded border border-white/[0.08] bg-elevated px-2 py-1.5 text-xs"
                  key={ev.id}
                >
                  {isImage && ev.signedUrl ? (
                    <Image
                      alt=""
                      className="size-5 rounded object-cover"
                      height={20}
                      src={ev.signedUrl}
                      unoptimized
                      width={20}
                    />
                  ) : (
                    <FileText className="text-accent" size={14} />
                  )}
                  <span className="max-w-[140px] truncate text-foreground">
                    {ev.file_name}
                  </span>
                  <Link
                    aria-label={`Preview ${ev.file_name}`}
                    className="text-accent hover:underline"
                    href={`/api/evidence/${ev.id}`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <ExternalLink size={12} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </li>
  );
}

export function AskYourSite({
  siteId,
  siteName,
  suggestedQuestions = [],
}: {
  siteId: string;
  siteName: string;
  suggestedQuestions?: string[];
}) {
  const boundAction = askSiteAction.bind(null, siteId);
  const [state, formAction, isPending] = useActionState<AskFormState, FormData>(
    boundAction,
    {},
  );
  const [questionValue, setQuestionValue] = useState("");

  const handleSuggestedClick = (suggested: string) => {
    setQuestionValue(suggested);
  };

  const result = state.result;

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-white/[0.08] bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-accent/20 bg-accent/[0.08] text-accent">
            <MessageCircleQuestion aria-hidden="true" size={18} strokeWidth={1.8} />
          </span>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-foreground">
              Ask questions about {siteName}
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted sm:text-sm">
              Answers are strictly grounded in site timeline updates and attached
              evidence. General assumptions and unrecorded facts are never invented.
            </p>
          </div>
        </div>

        <form action={formAction} className="mt-5 space-y-4">
          <div className="relative">
            <input
              aria-label="Question about site records"
              className="w-full rounded-md border border-white/[0.12] bg-[#121c24] px-4 py-3 pl-11 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              name="question"
              onChange={(e) => setQuestionValue(e.target.value)}
              placeholder="e.g. When was cement delivered? What was the worker count yesterday?"
              required
              type="text"
              value={questionValue}
            />
            <Search
              aria-hidden="true"
              className="absolute left-3.5 top-3.5 text-muted"
              size={17}
            />
            <button
              className="absolute right-2 top-2 inline-flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-xs font-semibold text-[#10231d] transition-colors hover:bg-[#8de2c2] disabled:opacity-50"
              disabled={isPending || questionValue.trim().length < 2}
              type="submit"
            >
              {isPending ? (
                <>
                  <Loader2 className="animate-spin" size={13} />
                  Searching...
                </>
              ) : (
                <>
                  <Sparkles size={13} />
                  Ask Site
                </>
              )}
            </button>
          </div>

          {state.error && (
            <p className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger/[0.07] px-3 py-2 text-xs font-medium text-danger">
              <AlertCircle size={14} />
              {state.error}
            </p>
          )}

          {suggestedQuestions.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <Lightbulb className="text-warning" size={13} />
                Suggested questions for this site:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((q) => (
                  <button
                    className="rounded-md border border-white/[0.07] bg-elevated px-2.5 py-1.5 text-left text-xs text-muted transition-colors hover:border-white/[0.18] hover:text-foreground"
                    key={q}
                    onClick={() => handleSuggestedClick(q)}
                    type="button"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </section>

      {/* Answer & Citations Card */}
      {result && (
        <section
          aria-labelledby="site-answer-heading"
          className="rounded-lg border border-white/[0.08] bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-4">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded bg-accent/[0.1] text-accent">
                {result.mode === "gemini" ? (
                  <Sparkles size={14} />
                ) : (
                  <Search size={14} />
                )}
              </span>
              <h3
                className="text-sm font-semibold text-foreground"
                id="site-answer-heading"
              >
                {result.mode === "gemini"
                  ? "AI Grounded Site Answer"
                  : "Keyword Search Match"}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {result.insufficient_evidence ? (
                <span className="inline-flex items-center gap-1 rounded bg-warning/10 px-2.5 py-0.5 text-xs font-medium text-warning">
                  <HelpCircle size={12} />
                  Insufficient Evidence
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">
                  <CheckCircle2 size={12} />
                  Grounded in Records
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Query: &ldquo;{result.question}&rdquo;
            </p>
            <div className="whitespace-pre-line rounded-md border border-white/[0.05] bg-[#121c24] p-4 text-sm leading-6 text-foreground">
              {result.answer}
            </div>

            {result.confidence_note && (
              <p className="flex items-start gap-1.5 text-xs leading-5 text-muted">
                {result.confidence_note.includes("Warning") ? (
                  <AlertTriangle
                    className="mt-0.5 shrink-0 text-danger"
                    size={14}
                  />
                ) : (
                  <Bot className="mt-0.5 shrink-0 text-accent" size={14} />
                )}
                <span>{result.confidence_note}</span>
              </p>
            )}
          </div>

          {/* Sources Section */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Cited Source Records ({result.sources.length})
              </h4>
              {result.sources.length === 0 && (
                <span className="text-xs text-muted">
                  No records supported this query
                </span>
              )}
            </div>

            {result.sources.length > 0 ? (
              <ul className="space-y-3">
                {result.sources.map((src) => (
                  <SourceCard key={src.event_id} siteId={siteId} source={src} />
                ))}
              </ul>
            ) : (
              <p className="rounded-md border border-white/[0.05] bg-[#121c24] p-4 text-xs leading-5 text-muted">
                No matching site updates or evidence items were cited for this
                answer.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
