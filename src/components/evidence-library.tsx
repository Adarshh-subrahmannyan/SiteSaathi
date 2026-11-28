"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Download,
  ExternalLink,
  Eye,
  FileAudio,
  FileImage,
  FileText,
  ReceiptText,
} from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/dialog";
import {
  getEvidenceCategoryLabel,
  type EvidenceCategory,
  type EvidenceListItem,
} from "@/lib/evidence-meta";

type FilterValue = "all" | EvidenceCategory;

const FILTER_OPTIONS: Array<{ value: FilterValue; label: string }> = [
  { value: "all", label: "All files" },
  { value: "photo", label: "Photos" },
  { value: "audio", label: "Audio" },
  { value: "document", label: "Documents" },
  { value: "delivery_slip", label: "Delivery slips" },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function CategoryIcon({ category }: { category: EvidenceCategory }) {
  switch (category) {
    case "photo":
      return <FileImage aria-hidden="true" size={14} />;
    case "audio":
      return <FileAudio aria-hidden="true" size={14} />;
    case "delivery_slip":
      return <ReceiptText aria-hidden="true" size={14} />;
    case "document":
    default:
      return <FileText aria-hidden="true" size={14} />;
  }
}

export function EvidenceLibrary({
  evidence,
  showSiteName = false,
  compact = false,
  showFilters = true,
}: {
  evidence: EvidenceListItem[];
  showSiteName?: boolean;
  compact?: boolean;
  showFilters?: boolean;
}) {
  const [filter, setFilter] = useState<FilterValue>("all");
  const [previewItem, setPreviewItem] = useState<EvidenceListItem | null>(null);

  const counts = useMemo(() => {
    const map: Record<FilterValue, number> = {
      all: evidence.length,
      photo: 0,
      audio: 0,
      document: 0,
      delivery_slip: 0,
    };
    for (const item of evidence) {
      map[item.category] += 1;
    }
    return map;
  }, [evidence]);

  const filtered = useMemo(() => {
    if (filter === "all") return evidence;
    return evidence.filter((item) => item.category === filter);
  }, [evidence, filter]);

  if (evidence.length === 0) {
    return (
      <p className="rounded-md border border-outline-variant/45 bg-surface p-4 text-sm leading-6 text-muted">
        No photos, audio recordings, delivery slips, or documents have been
        added yet.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {showFilters && (
        <div
          aria-label="Filter evidence by type"
          className="flex flex-wrap items-center gap-2"
          role="group"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            return (
              <button
                aria-pressed={active}
                className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-white text-[#12131a]"
                    : "border border-outline-variant/45 bg-elevated text-muted hover:border-primary/40 hover:text-foreground"
                }`}
                key={option.value}
                onClick={() => setFilter(option.value)}
                type="button"
              >
                {option.label} ({counts[option.value]})
              </button>
            );
          })}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-outline-variant/45 bg-surface p-6 text-center">
          <p className="text-sm text-muted">
            No {FILTER_OPTIONS.find((o) => o.value === filter)?.label.toLowerCase()}{" "}
            found.
          </p>
          <Button
            className="mt-3"
            onClick={() => setFilter("all")}
            size="sm"
            variant="outline"
          >
            Show all files
          </Button>
        </div>
      ) : (
        <ul
          className={`grid gap-3 ${
            compact ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"
          }`}
        >
          {filtered.map((item) => {
            const isImage = item.mime_type.startsWith("image/");
            const isAudio = item.mime_type.startsWith("audio/");
            const previewUrl = `/api/evidence/${item.id}`;
            const downloadUrl = `/api/evidence/${item.id}?download=1`;

            return (
              <li
                className="flex flex-col overflow-hidden rounded-lg border border-outline-variant/45 bg-surface"
                key={item.id}
              >
                {isImage ? (
                  <button
                    aria-label={`Preview ${item.file_name}`}
                    className="group relative block w-full bg-surface-container-low text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                    onClick={() => setPreviewItem(item)}
                    type="button"
                  >
                    <Image
                      alt={`Site evidence: ${item.file_name}`}
                      className="h-44 w-full object-cover transition-opacity group-hover:opacity-90"
                      height={176}
                      src={item.signedUrl}
                      unoptimized
                      width={320}
                    />
                  </button>
                ) : isAudio ? (
                  <div className="flex h-44 flex-col justify-between bg-surface-container-low p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-info">
                      <FileAudio aria-hidden="true" size={16} />
                      Voice recording
                    </div>
                    <audio
                      className="w-full"
                      controls
                      preload="none"
                      src={previewUrl}
                    >
                      Your browser does not support audio playback.
                    </audio>
                    <p className="text-[11px] text-muted">
                      Private site audio · {formatBytes(item.size_bytes)}
                    </p>
                  </div>
                ) : (
                  <button
                    aria-label={`Preview ${item.file_name}`}
                    className="flex h-44 w-full flex-col items-center justify-center gap-2 bg-surface-container-low px-4 text-center text-sm font-medium text-muted transition-colors hover:text-foreground"
                    onClick={() => setPreviewItem(item)}
                    type="button"
                  >
                    <CategoryIcon category={item.category} />
                    <span>
                      {item.mime_type === "application/pdf"
                        ? "PDF document — click to preview"
                        : item.mime_type}
                    </span>
                  </button>
                )}

                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="default">
                        <CategoryIcon category={item.category} />
                        {getEvidenceCategoryLabel(item.category)}
                      </Badge>
                      {showSiteName && (
                        <Link
                          className="truncate text-xs font-medium text-accent hover:underline"
                          href={`/sites/${item.site_id}`}
                        >
                          {item.siteName}
                        </Link>
                      )}
                    </div>

                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.file_name}
                    </p>

                    <p className="text-xs text-muted">
                      {formatBytes(item.size_bytes)} · Uploaded by{" "}
                      {item.uploaderName} ·{" "}
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>

                    {item.linkedEvent && (
                      <div className="rounded-md border border-outline-variant/40 bg-elevated p-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            className="min-w-0 flex-1 truncate text-xs font-medium text-foreground hover:text-accent hover:underline"
                            href={`/sites/${item.site_id}#event-${item.linkedEvent.id}`}
                          >
                            {item.linkedEvent.title}
                          </Link>
                          <StatusBadge status={item.linkedEvent.status} />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-3 border-t border-outline-variant/40 pt-3 text-xs">
                    <button
                      className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                      onClick={() => setPreviewItem(item)}
                      type="button"
                    >
                      <Eye aria-hidden="true" size={13} />
                      Preview
                    </button>
                    <Link
                      className="inline-flex items-center gap-1 font-semibold text-muted hover:text-foreground hover:underline"
                      href={downloadUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <Download aria-hidden="true" size={13} />
                      Download
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ModalDialog
        description={
          previewItem
            ? `${previewItem.siteName} · Uploaded by ${previewItem.uploaderName} · ${new Date(previewItem.created_at).toLocaleString()}`
            : undefined
        }
        onClose={() => setPreviewItem(null)}
        open={previewItem !== null}
        title={previewItem?.file_name ?? "Evidence preview"}
      >
        {previewItem && (
          <div className="space-y-4">
            {previewItem.mime_type.startsWith("image/") && (
              <Image
                alt={`Evidence preview: ${previewItem.file_name}`}
                className="max-h-[65dvh] w-full rounded-md bg-surface-container-low object-contain"
                height={600}
                src={previewItem.signedUrl}
                unoptimized
                width={900}
              />
            )}

            {previewItem.mime_type.startsWith("audio/") && (
              <div className="rounded-md border border-outline-variant/45 bg-surface-container-low p-5">
                <audio
                  className="w-full"
                  controls
                  preload="metadata"
                  src={`/api/evidence/${previewItem.id}`}
                >
                  Your browser does not support audio playback.
                </audio>
              </div>
            )}

            {previewItem.mime_type === "application/pdf" && (
              <iframe
                className="h-[65dvh] w-full rounded-md border border-outline-variant/45 bg-surface-container-low"
                src={`/api/evidence/${previewItem.id}`}
                title={previewItem.file_name}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/45 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">
                  <CategoryIcon category={previewItem.category} />
                  {getEvidenceCategoryLabel(previewItem.category)}
                </Badge>
                {previewItem.linkedEvent && (
                  <Link
                    className="inline-flex items-center gap-2 text-xs font-medium text-accent hover:underline"
                    href={`/sites/${previewItem.site_id}#event-${previewItem.linkedEvent.id}`}
                    onClick={() => setPreviewItem(null)}
                  >
                    <span>{previewItem.linkedEvent.title}</span>
                    <StatusBadge status={previewItem.linkedEvent.status} />
                  </Link>
                )}
              </div>
              <div className="flex items-center gap-3">
                <Link
                  className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-foreground hover:underline"
                  href={`/api/evidence/${previewItem.id}`}
                  rel="noreferrer"
                  target="_blank"
                >
                  <ExternalLink aria-hidden="true" size={13} />
                  Open file
                </Link>
                <Button asChild size="sm">
                  <Link
                    href={`/api/evidence/${previewItem.id}?download=1`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <Download aria-hidden="true" size={13} />
                    Download
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
