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
        "m-auto max-h-[90dvh] w-[min(92vw,760px)] overflow-hidden rounded-xl border border-outline-variant/60 bg-surface p-0 text-foreground shadow-[0_20px_45px_-12px_rgba(11,28,48,0.16)] backdrop:bg-[#0b1c30]/35 backdrop:backdrop-blur-xs",
        className,
      )}
      onClose={handleClose}
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="flex items-start justify-between gap-4 border-b border-outline-variant/40 bg-surface-container-low/60 px-5 py-4">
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
          aria-label="Close dialog"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-[#2d2e37] text-white transition-all hover:bg-white/20 hover:border-white/40 focus-visible:outline-2 focus-visible:outline-primary cursor-pointer shadow-xs"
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
