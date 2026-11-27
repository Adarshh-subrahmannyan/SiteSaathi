import Image from "next/image";
import Link from "next/link";
import type { StoredEvidence } from "@/lib/evidence";

function formatBytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function EvidenceLibrary({
  evidence,
}: {
  evidence: StoredEvidence[];
}) {
  if (evidence.length === 0) {
    return (
      <p className="rounded-md border border-white/[0.07] bg-surface p-4 text-sm leading-6 text-muted">
        No photos or documents have been added to this site.
      </p>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {evidence.map((item) => {
        const isImage = item.mime_type.startsWith("image/");
        const previewUrl = `/api/evidence/${item.id}`;
        const downloadUrl = `/api/evidence/${item.id}?download=1`;
        return (
          <li
            className="overflow-hidden rounded-lg border border-white/[0.07] bg-surface"
            key={item.id}
          >
            {isImage ? (
              <Link
                aria-label={`Preview ${item.file_name}`}
                className="block bg-[#111b23]"
                href={previewUrl}
                rel="noreferrer"
                target="_blank"
              >
                <Image
                  alt={`Site evidence: ${item.file_name}`}
                  className="h-44 w-full object-cover"
                  height={176}
                  src={item.signedUrl}
                  unoptimized
                  width={320}
                />
              </Link>
            ) : (
              <div className="flex h-44 items-center justify-center bg-[#111b23] px-4 text-center text-sm font-medium text-muted">
                {item.mime_type === "application/pdf"
                  ? "PDF document"
                  : item.mime_type}
              </div>
            )}
            <div className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {item.file_name}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {formatBytes(item.size_bytes)} ·{" "}
                  {new Date(item.created_at).toLocaleString()}
                </p>
                {item.site_event_id && (
                  <p className="mt-1 text-xs text-accent">Linked to a site update</p>
                )}
              </div>
              <span className="flex shrink-0 flex-col items-end gap-2">
                <Link
                  className="text-xs font-semibold text-accent hover:underline"
                  href={previewUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Preview
                </Link>
                <Link
                  className="text-xs font-semibold text-muted hover:text-foreground hover:underline"
                  href={downloadUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Download
                </Link>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
