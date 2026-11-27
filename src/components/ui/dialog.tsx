"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Native modal <dialog> wrapper following modern web dialog guidance:
 * - Uses showModal() for top-layer focus containment & Esc/back-gesture support.
 * - Uses closedby="any" with a pointer-position fallback for light-dismiss.
 * - Never manually adds role="dialog" or aria-modal.
 */
export function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Native light-dismiss fallback when closedby="any" is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  function handleClose() {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onClose();
  }

  return (
    <dialog
      aria-describedby={description ? descId : undefined}
      aria-labelledby={titleId}
      className={cn(
        "m-auto max-h-[90dvh] w-[min(92vw,760px)] overflow-hidden rounded-lg border border-white/[0.12] bg-surface p-0 text-foreground shadow-2xl shadow-black/50 backdrop:bg-[#080d12]/80 backdrop:backdrop-blur-xs",
        className,
      )}
      onClose={handleClose}
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4">
        <div className="min-w-0">
          <h1
            className="truncate text-base font-semibold text-foreground"
            id={titleId}
          >
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-xs text-muted" id={descId}>
              {description}
            </p>
          )}
        </div>
        <button
          aria-label="Close preview"
          className="flex size-10 shrink-0 items-center justify-center rounded-md border border-white/[0.1] bg-elevated text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          onClick={() => dialogRef.current?.close()}
          type="button"
        >
          <X aria-hidden="true" size={18} />
        </button>
      </div>
      <div className="max-h-[calc(90dvh-76px)] overflow-y-auto p-4 sm:p-5">
        {children}
      </div>
    </dialog>
  );
}
