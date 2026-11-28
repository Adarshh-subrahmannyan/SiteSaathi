"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageCircleQuestion,
  Search,
  Sparkles,
} from "lucide-react";
import { motion } from "motion/react";
import { askSiteAction, type AskFormState } from "@/app/sites/[siteId]/ask/actions";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { GroundedSource } from "@/lib/ask-contract";
import { formatEventTypeLabel } from "@/lib/evidence-meta";

function SourceCard({
  source,
  siteId,
}: {
  source: GroundedSource;
  siteId: string;
}) {
  return (
    <li className="rounded-lg border border-outline-variant/45 bg-surface p-4 transition-colors hover:border-primary/40">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={source.status} />
            <Badge variant="outline">
              {formatEventTypeLabel(source.event_type)}
            </Badge>
            {source.occurred_on && (
              <span className="flex items-center gap-1 text-xs text-muted">
                <Calendar aria-hidden="true" size={12} />
                {source.occurred_on}
              </span>
            )}
          </div>
          <h4 className="mt-2.5 text-sm font-semibold text-foreground">
            {source.title}
          </h4>
          <p className="mt-1 line-clamp-3 text-xs leading-5 text-muted">
            {source.details}
          </p>
        </div>
        <Link
          className="inline-flex min-h-9 items-center gap-1 rounded-md border border-outline-variant/65 px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-primary/40 hover:text-foreground"
          href={`/sites/${siteId}#event-${source.event_id}`}
        >
          View update
          <ArrowRight aria-hidden="true" size={12} />
        </Link>
      </div>

      {source.linkedEvidence && source.linkedEvidence.length > 0 && (
        <div className="mt-3 border-t border-outline-variant/40 pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Linked Evidence
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {source.linkedEvidence.map((ev) => {
              const isImage = ev.mime_type.startsWith("image/");
              return (
                <div
                  className="flex items-center gap-2 rounded border border-outline-variant/45 bg-elevated px-2 py-1.5 text-xs"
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
                    <FileText
                      aria-hidden="true"
                      className="text-accent"
                      size={14}
                    />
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
                    <ExternalLink aria-hidden="true" size={12} />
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
  const confirmedCount =
    result?.sources.filter((s) => s.status === "confirmed").length ?? 0;
  const unconfirmedCount =
    result?.sources.filter((s) => s.status !== "confirmed").length ?? 0;

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-accent/20 bg-accent/[0.08] text-accent">
            <MessageCircleQuestion
              aria-hidden="true"
              size={18}
              strokeWidth={1.8}
            />
          </span>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-foreground">
              Ask questions about {siteName}
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted sm:text-sm">
              Answers are grounded strictly in site records and attached
              evidence, distinguishing reported updates from confirmed facts.
            </p>
          </div>
        </div>

        <form action={formAction} className="mt-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Input
                aria-label="Question about site records"
                className="pl-10"
                enterKeyHint="search"
                name="question"
                onChange={(e) => setQuestionValue(e.target.value)}
                placeholder="e.g. When was cement delivered? What was the worker count?"
                required
                type="text"
                value={questionValue}
              />
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                size={16}
              />
            </div>
            <Button
              disabled={isPending || questionValue.trim().length < 2}
              type="submit"
            >
              {isPending ? (
                <>
                  <Loader2
                    aria-hidden="true"
                    className="motion-safe:animate-spin"
                    size={15}
                  />
                  Searching…
                </>
              ) : (
                <>
                  <Sparkles aria-hidden="true" size={15} />
                  Ask site
                </>
              )}
            </Button>
          </div>

          {state.error && (
            <p
              className="animate-fade-in flex items-center gap-2 rounded-md border border-danger/25 bg-danger/[0.08] px-3 py-2 text-xs font-medium text-danger"
              role="alert"
            >
              <AlertCircle aria-hidden="true" size={14} />
              {state.error}
            </p>
          )}

          {suggestedQuestions.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <Lightbulb
                  aria-hidden="true"
                  className="text-warning"
                  size={13}
                />
                Suggested questions from site records:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedQuestions.map((q) => (
                  <button
                    className="min-h-9 rounded-md border border-outline-variant/45 bg-elevated px-3 py-1.5 text-left text-xs text-muted transition-colors hover:border-primary/40 hover:text-foreground"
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
        <motion.section
          animate={{ opacity: 1, y: 0 }}
          aria-labelledby="site-answer-heading"
          className="rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-6"
          initial={{ opacity: 0, y: 8 }}
          key={`${result.question}-${result.sources.length}`}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/40 pb-4">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded bg-accent/[0.1] text-accent">
                {result.mode === "gemini" ? (
                  <Sparkles aria-hidden="true" size={14} />
                ) : (
                  <Search aria-hidden="true" size={14} />
                )}
              </span>
              <h3
                className="text-sm font-semibold text-foreground"
                id="site-answer-heading"
              >
                {result.mode === "gemini"
                  ? "Grounded site answer"
                  : "Record search match"}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {result.insufficient_evidence ? (
                <Badge variant="warning">
                  <HelpCircle aria-hidden="true" size={12} />
                  Not found in site records
                </Badge>
              ) : (
                <Badge variant="accent">
                  <CheckCircle2 aria-hidden="true" size={12} />
                  Grounded in site records
                </Badge>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Question: &ldquo;{result.question}&rdquo;
            </p>
            <div className="whitespace-pre-line rounded-md border border-outline-variant/40 bg-surface-container-low p-4 text-sm leading-6 text-foreground">
              {result.answer}
            </div>

            {result.sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>Source breakdown:</span>
                {confirmedCount > 0 && (
                  <Badge variant="accent">
                    {confirmedCount} confirmed
                  </Badge>
                )}
                {unconfirmedCount > 0 && (
                  <Badge variant="info">
                    {unconfirmedCount} reported / unconfirmed
                  </Badge>
                )}
              </div>
            )}

            {result.confidence_note && (
              <p className="flex items-start gap-1.5 text-xs leading-5 text-muted">
                {result.confidence_note.includes("Warning") ? (
                  <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-danger"
                    size={14}
                  />
                ) : (
                  <Bot
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-accent"
                    size={14}
                  />
                )}
                <span>{result.confidence_note}</span>
              </p>
            )}
          </div>

          {/* Sources Section */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Source records ({result.sources.length})
              </h4>
              {result.sources.length === 0 && (
                <span className="text-xs text-muted">
                  Not found in site records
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
              <p className="rounded-md border border-outline-variant/35 bg-surface-container-low p-4 text-xs leading-5 text-muted">
                Not found in site records. No matching updates or attached
                evidence supported this question.
              </p>
            )}
          </div>
        </motion.section>
      )}
    </div>
  );
}
