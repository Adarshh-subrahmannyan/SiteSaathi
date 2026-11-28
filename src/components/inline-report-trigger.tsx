"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/dialog";
import { CreateSiteUpdateForm } from "@/components/site-forms";
import type { Site } from "@/lib/site-data";

export function InlineReportTrigger({
  site,
  children,
  className,
  ariaLabel,
}: {
  site: Site;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  function openReport() {
    setOpen(true);
  }

  function closeReport() {
    setOpen(false);
  }

  return (
    <>
      <Button
        aria-label={ariaLabel}
        className={className}
        onClick={openReport}
        type="button"
      >
        {children}
      </Button>
      <ModalDialog
        description="Enter what was observed or reported. This record will be saved as reported until a site manager reviews it."
        onClose={closeReport}
        open={open}
        title={`Add daily update — ${site.name}`}
      >
        <CreateSiteUpdateForm site={site} />
      </ModalDialog>
    </>
  );
}
