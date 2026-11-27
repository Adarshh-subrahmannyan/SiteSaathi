import {
  Building2,
  CalendarDays,
  ChevronDown,
  FileImage,
  House,
  LogOut,
  MessageCircleQuestion,
  Mic,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/auth/actions";
import { PageTransition } from "@/components/motion-provider";
import type { Site } from "@/lib/site-data";

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  href: string;
};

function SitePicker({
  compact = false,
  sites,
  activeSiteId,
}: {
  compact?: boolean;
  sites: Site[];
  activeSiteId?: string;
}) {
  const selectedSiteName =
    sites.find((site) => site.id === activeSiteId)?.name ??
    (sites.length === 1 ? sites[0].name : "All sites");

  return (
    <details className={`site-picker group relative ${compact ? "min-w-0" : ""}`}>
      <summary
        aria-label="Choose a site"
        className={`flex min-h-11 cursor-pointer list-none items-center gap-2.5 rounded-md border border-white/[0.08] bg-elevated px-3 text-left outline-none transition-colors hover:border-white/[0.16] focus-visible:ring-2 focus-visible:ring-accent/70 [&::-webkit-details-marker]:hidden ${
          compact ? "max-w-[170px] px-2.5" : "w-full"
        }`}
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded bg-white/[0.06] text-accent">
          <Building2 aria-hidden="true" size={14} strokeWidth={1.8} />
        </span>
        <span className="min-w-0 flex-1">
          {!compact && (
            <span className="block text-[11px] leading-4 text-muted">
              Current site
            </span>
          )}
          <span className="block truncate text-xs font-medium text-foreground sm:text-sm">
            {selectedSiteName}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="shrink-0 text-muted transition-transform group-open:rotate-180"
          size={14}
        />
      </summary>
      <div
        className={`absolute ${compact ? "right-0" : "left-0"} top-[calc(100%+8px)] z-30 w-64 rounded-md border border-white/[0.1] bg-elevated p-3 shadow-xl shadow-black/30`}
      >
        <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted/80">
          Your sites
        </p>
        <div className="max-h-64 space-y-1 overflow-y-auto">
          {sites.length === 0 ? (
            <p className="px-2 py-1 text-xs leading-5 text-muted">
              No sites yet. Create one to start a site record.
            </p>
          ) : (
            sites.map((site) => (
              <Link
                className={`block truncate rounded px-2 py-2 text-sm transition-colors hover:bg-white/[0.05] ${
                  site.id === activeSiteId
                    ? "font-semibold text-accent"
                    : "text-foreground"
                }`}
                href={`/sites/${site.id}`}
                key={site.id}
              >
                {site.name}
              </Link>
            ))
          )}
        </div>
        <Link
          className="mt-2 block rounded border-t border-white/[0.07] px-2 pt-3 text-sm font-medium text-accent hover:underline"
          href="/sites/new"
        >
          Create a site
        </Link>
      </div>
    </details>
  );
}

function Navigation({
  mobile = false,
  activeHref,
  activeSiteId,
  sites = [],
}: {
  mobile?: boolean;
  activeHref?: string | null;
  activeSiteId?: string;
  sites?: Site[];
}) {
  const resolvedSiteId = activeSiteId ?? sites[0]?.id;
  const askHref = resolvedSiteId ? `/sites/${resolvedSiteId}/ask` : "/ask";
  const evidenceHref = activeSiteId
    ? `/evidence?siteId=${activeSiteId}`
    : "/evidence";
  const captureHref = resolvedSiteId
    ? `/sites/${resolvedSiteId}/voice`
    : "/sites/new";

  const baseItems: NavigationItem[] = [
    { label: "Home", icon: House, href: "/" },
    { label: "Timeline", icon: CalendarDays, href: "/timeline" },
    { label: mobile ? "Ask" : "Ask your site", icon: MessageCircleQuestion, href: askHref },
    { label: "Evidence", icon: FileImage, href: evidenceHref },
  ];

  const items: NavigationItem[] = mobile
    ? [
        ...baseItems.slice(0, 2),
        { label: "Capture", icon: Mic, href: captureHref },
        ...baseItems.slice(2),
      ]
    : baseItems;

  return (
    <nav aria-label={mobile ? "Mobile navigation" : "Main navigation"}>
      <ul className={mobile ? "grid grid-cols-5 items-end gap-1" : "space-y-1"}>
        {items.map(({ label, icon: Icon, href }) => {
          const isCapture = label === "Capture";
          const active =
            href === activeHref ||
            (isCapture && activeHref === "/capture") ||
            (activeHref === "/ask" && href.includes("/ask")) ||
            (activeHref === "/evidence" && href.includes("/evidence")) ||
            (activeHref === "/timeline" && href === "/timeline");

          if (mobile && isCapture) {
            return (
              <li className="flex min-w-0 flex-col items-center" key={label}>
                <Link
                  aria-current={active ? "page" : undefined}
                  aria-label="Record site update"
                  className={`flex size-12 -translate-y-2 items-center justify-center rounded-full shadow-lg transition-transform motion-safe:active:scale-[0.94] ${
                    active
                      ? "bg-[#8de2c2] text-[#10231d] ring-2 ring-accent/50 shadow-accent/25"
                      : "bg-accent text-[#10231d] shadow-accent/20 hover:bg-[#8de2c2]"
                  }`}
                  href={href}
                >
                  <Icon aria-hidden="true" size={20} strokeWidth={2.2} />
                </Link>
                <span
                  className={`mt-0.5 text-[10px] font-semibold ${
                    active ? "text-accent" : "text-muted"
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          }

          return (
            <li className="min-w-0" key={label}>
              <Link
                aria-current={active ? "page" : undefined}
                className={
                  mobile
                    ? `flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-1 text-[10px] font-semibold transition-colors ${
                        active
                          ? "bg-accent/[0.1] text-accent"
                          : "text-muted hover:bg-white/[0.04] hover:text-foreground"
                      }`
                    : `flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors ${
                        active
                          ? "bg-accent/[0.1] text-accent"
                          : "text-muted hover:bg-white/[0.04] hover:text-foreground"
                      }`
                }
                href={href}
              >
                <Icon
                  aria-hidden="true"
                  size={mobile ? 18 : 17}
                  strokeWidth={1.8}
                />
                <span className="truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteShell({
  children,
  authEnabled = false,
  sites = [],
  activeSiteId,
  activeHref = "/",
}: {
  children: ReactNode;
  authEnabled?: boolean;
  sites?: Site[];
  activeSiteId?: string;
  activeHref?: string | null;
}) {
  const voiceTargetHref = activeSiteId
    ? `/sites/${activeSiteId}/voice`
    : sites[0]
      ? `/sites/${sites[0].id}/voice`
      : "/sites/new";

  return (
    <div className="min-h-dvh bg-background text-foreground md:flex">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-white/[0.07] bg-[#121c24] px-4 py-5 md:flex">
        <Link
          aria-label="SiteSaathi home"
          className="flex items-center gap-3 rounded-md px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
          href="/"
        >
          <Image
            alt=""
            className="size-9 rounded-md"
            height={36}
            priority
            src="/site-mark.svg"
            width={36}
          />
          <span>
            <span className="block text-sm font-semibold tracking-[-0.02em] text-foreground">
              SiteSaathi
            </span>
            <span className="mt-0.5 block text-[11px] text-muted">
              Site memory, made clear
            </span>
          </span>
        </Link>

        <div className="mt-7">
          <SitePicker activeSiteId={activeSiteId} sites={sites} />
        </div>

        <div className="mt-7">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted/80">
            Workspace
          </p>
          <Navigation
            activeHref={activeHref}
            activeSiteId={activeSiteId}
            sites={sites}
          />
        </div>

        <Link
          className="mt-6 flex min-h-11 items-center justify-center gap-2 rounded-md bg-accent px-3 text-sm font-semibold text-[#10231d] transition-colors hover:bg-[#8de2c2] motion-safe:active:scale-[0.97]"
          href={voiceTargetHref}
        >
          <Mic aria-hidden="true" size={16} />
          Record site update
        </Link>

        <div className="mt-auto rounded-md border border-white/[0.07] bg-surface p-3">
          <p className="text-xs font-medium text-foreground">Trust policy</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            Reported updates stay distinct from human-confirmed site records.
          </p>
          {authEnabled && (
            <form
              action={signOut}
              className="mt-3 border-t border-white/[0.07] pt-3"
            >
              <button
                className="flex min-h-10 w-full items-center gap-2 rounded-md px-2 text-sm font-medium text-muted transition-colors hover:bg-white/[0.05] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                type="submit"
              >
                <LogOut aria-hidden="true" size={15} />
                Sign out
              </button>
            </form>
          )}
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col md:pl-[248px]">
        <header className="flex min-h-[64px] items-center justify-between gap-3 border-b border-white/[0.07] px-4 sm:px-6 md:hidden">
          <Link
            aria-label="SiteSaathi home"
            className="flex shrink-0 items-center gap-2 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
            href="/"
          >
            <Image
              alt=""
              className="size-8 rounded-md"
              height={32}
              priority
              src="/site-mark.svg"
              width={32}
            />
            <span className="text-sm font-semibold tracking-[-0.02em] text-foreground">
              SiteSaathi
            </span>
          </Link>
          <div className="flex min-w-0 items-center gap-2">
            <SitePicker activeSiteId={activeSiteId} compact sites={sites} />
            {authEnabled && (
              <form action={signOut}>
                <button
                  aria-label="Sign out"
                  className="flex size-11 shrink-0 items-center justify-center rounded-md border border-white/[0.07] bg-elevated text-muted outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent/70"
                  type="submit"
                >
                  <LogOut aria-hidden="true" size={17} />
                </button>
              </form>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:px-9 md:pb-10 md:pt-10 xl:px-12">
          <PageTransition>{children}</PageTransition>
          <footer className="mt-10 border-t border-white/[0.07] pt-4 text-xs leading-5 text-muted">
            SiteSaathi keeps reported information distinct from confirmed
            records.
          </footer>
        </main>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/[0.08] bg-[#121c24]/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-1.5 backdrop-blur md:hidden">
          <Navigation
            activeHref={activeHref}
            activeSiteId={activeSiteId}
            mobile
            sites={sites}
          />
        </div>
      </div>
    </div>
  );
}
