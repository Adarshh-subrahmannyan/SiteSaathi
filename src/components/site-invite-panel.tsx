"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound, Trash2 } from "lucide-react";
import { createSiteInvite, revokeSiteInvite, type SiteActionState } from "@/app/sites/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { SiteInvite } from "@/lib/site-data";

const initialState: SiteActionState = {};

export function SiteInvitePanel({
  siteId,
  invites,
}: {
  siteId: string;
  invites: SiteInvite[];
}) {
  const [state, action, pending] = useActionState(createSiteInvite, initialState);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function copyCode(id: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <KeyRound aria-hidden="true" className="text-accent" size={16} />
            Team invite codes
          </h2>
          <p className="mt-1 text-sm text-muted">
            Share an invite code so teammates can join this site during sign-up.
          </p>
        </div>
      </div>

      <form action={action} className="flex flex-wrap items-center gap-2.5">
        <input name="site_id" type="hidden" value={siteId} />
        <label className="sr-only" htmlFor={`invite-role-${siteId}`}>
          Member role
        </label>
        <Select
          className="w-auto min-w-44"
          defaultValue="member"
          disabled={pending}
          id={`invite-role-${siteId}`}
          name="role"
        >
          <option value="member">Site member</option>
          <option value="site_supervisor">Site supervisor</option>
        </Select>
        <Button disabled={pending} type="submit" variant="secondary">
          {pending ? "Creating…" : "Generate invite code"}
        </Button>
      </form>

      {state.error && (
        <p className="rounded-md border border-danger/30 bg-danger/[0.08] p-3 text-xs text-danger" role="alert">
          {state.error}
        </p>
      )}

      {invites.length > 0 && (
        <ul className="space-y-2">
          {invites.map((invite) => (
            <li
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-outline-variant/45 bg-elevated px-3.5 py-2.5"
              key={invite.id}
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <code className="text-sm font-semibold tracking-wider text-accent">
                  {invite.code}
                </code>
                <Badge variant="outline">
                  {invite.role === "site_supervisor" ? "Supervisor" : "Member"}
                </Badge>
                <span className="text-xs text-muted">
                  Expires {new Date(invite.expires_at).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  aria-label={`Copy invite code ${invite.code}`}
                  onClick={() => void copyCode(invite.id, invite.code)}
                  size="sm"
                  variant="ghost"
                >
                  {copiedId === invite.id ? (
                    <>
                      <Check aria-hidden="true" size={13} />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy aria-hidden="true" size={13} />
                      Copy
                    </>
                  )}
                </Button>
                <form action={revokeSiteInvite}>
                  <input name="invite_id" type="hidden" value={invite.id} />
                  <input name="site_id" type="hidden" value={siteId} />
                  <Button
                    aria-label={`Revoke invite code ${invite.code}`}
                    size="sm"
                    type="submit"
                    variant="ghost"
                  >
                    <Trash2 aria-hidden="true" size={13} />
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
