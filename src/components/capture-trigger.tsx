"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/dialog";
import { VoiceRecorder } from "@/components/voice-recorder";

export function CaptureTrigger({
  siteId,
  siteName,
  children,
  className,
  ariaLabel,
}: {
  siteId: string;
  siteName?: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  function openCapture() {
    setOpen(true);
  }

  function closeCapture() {
    setOpen(false);
  }

  return (
    <>
      <Button
        aria-label={ariaLabel}
        className={className}
        onClick={openCapture}
        type="button"
      >
        {children}
      </Button>
      <ModalDialog
        description={`Record a voice update for ${siteName ?? "this site"}. Audio is transcribed into an editable candidate for human review.`}
        onClose={closeCapture}
        open={open}
        title={`Record at ${siteName ?? "your site"}`}
      >
        <VoiceRecorder autoStart siteId={siteId} siteName={siteName} />
      </ModalDialog>
    </>
  );
}
