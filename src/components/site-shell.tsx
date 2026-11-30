import {
  Building2,
  CalendarDays,
  ChevronDown,
  FileImage,
  HardHat,
  House,
  LogOut,
  MessageCircleQuestion,
  Mic,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/auth/actions";
import { PageTransition } from "@/components/motion-provider";
import type { Site } from "@/lib/site-data";

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  href: string;
  matchKey: string;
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
        className={`flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-xl border border-outline-variant/50 bg-surface-container-low px-3 text-left outline-none transition-colors hover:bg-surface-container focus-visible:ring-2 focus-visible:ring-primary-container/50 [&::-webkit-details-marker]:hidden ${
          compact ? "max-w-[160px] px-2.5" : "max-w-[220px]"
        }`}
      >
        <Building2
          aria-hidden="true"
          className="shrink-0 text-primary"
          size={15}
          strokeWidth={1.9}
        />
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground sm:text-sm">
          {selectedSiteName}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
          size={13}
        />
      </summary>
      <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-2xl border border-outline-variant/60 bg-surface p-2.5 shadow-[0_16px_40px_-8px_rgba(0,0,0,0.4)]">
        <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          Your sites
        </p>
        <div className="max-h-64 space-y-0.5 overflow-y-auto">
          {sites.length === 0 ? (
            <p className="px-2.5 py-2 text-xs leading-5 text-muted">
              No sites yet. Create one to start a site record.
            </p>
          ) : (
            sites.map((site) => (
              <Link
                className={`block truncate rounded-xl px-2.5 py-2 text-sm transition-colors hover:bg-surface-container-low ${
                  site.id === activeSiteId
                    ? "bg-surface-container font-semibold text-primary"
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
          className="mt-2 block rounded-xl border-t border-outline-variant/40 px-2.5 pt-2.5 pb-1 text-sm font-semibold text-primary hover:underline"
          href="/sites/new"
        >
          + Create a site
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

  const desktopItems: NavigationItem[] = [
    { label: "Sites & Projects", icon: House, href: "/", matchKey: "/" },
    {
      label: "Site Timeline",
      icon: CalendarDays,
      href: resolvedSiteId ? `/sites/${resolvedSiteId}` : "/timeline",
      matchKey: "/timeline",
    },
    {
      label: "Voice Ingest & Review",
      icon: Mic,
      href: captureHref,
      matchKey: "/capture",
    },
    {
      label: "Evidence Library",
      icon: FileImage,
      href: evidenceHref,
      matchKey: "/evidence",
    },
    {
      label: "Ask Your Site",
      icon: MessageCircleQuestion,
      href: askHref,
      matchKey: "/ask",
    },
  ];

  const mobileItems: NavigationItem[] = [
    { label: "Home", icon: House, href: "/", matchKey: "/" },
    {
      label: "Timeline",
      icon: CalendarDays,
      href: "/timeline",
      matchKey: "/timeline",
    },
    { label: "Capture", icon: Mic, href: captureHref, matchKey: "/capture" },
    {
      label: "Ask",
      icon: MessageCircleQuestion,
      href: askHref,
      matchKey: "/ask",
    },
    {
      label: "Evidence",
      icon: FileImage,
      href: evidenceHref,
      matchKey: "/evidence",
    },
  ];

  const items = mobile ? mobileItems : desktopItems;

  return (
    <nav aria-label={mobile ? "Mobile navigation" : "Main navigation"}>
      <ul
        className={
          mobile
            ? "grid grid-cols-5 items-end"
            : "flex items-center gap-0.5"
        }
      >
        {items.map(({ label, icon: Icon, href, matchKey }) => {
          const isCapture = mobile && matchKey === "/capture";
          const active =
            href === activeHref ||
            (matchKey === "/capture" && activeHref === "/capture") ||
            (matchKey === "/ask" &&
              (activeHref === "/ask" || Boolean(activeHref?.includes("/ask")))) ||
            (matchKey === "/evidence" &&
              (activeHref === "/evidence" ||
                Boolean(activeHref?.includes("/evidence")))) ||
            (matchKey === "/timeline" &&
              (activeHref === "/timeline" ||
                (Boolean(activeSiteId) && activeHref === `/sites/${activeSiteId}`)));

          if (isCapture) {
            return (
              <li className="flex min-w-0 flex-col items-center pb-1" key={label}>
                <Link
                  aria-current={active ? "page" : undefined}
                  aria-label="Record site update"
                  className={`flex size-14 -translate-y-3 items-center justify-center rounded-full bg-white text-[#12131a] shadow-lg shadow-black/50 transition-transform motion-safe:active:scale-[0.90] ${
                    active ? "ring-2 ring-white/50 ring-offset-2 ring-offset-background" : ""
                  }`}
                  href={href}
                >
                  <Icon aria-hidden="true" size={22} strokeWidth={2.2} />
                </Link>
                <span
                  className={`-mt-1 text-[10px] font-semibold leading-none ${
                    active ? "text-white" : "text-muted"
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
                    ? `flex flex-col items-center justify-end gap-1 py-2 px-1 text-[10px] font-semibold transition-colors ${
                        active
                          ? "text-white"
                          : "text-muted hover:text-foreground"
                      }`
                    : `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? "bg-white text-[#12131a] font-semibold shadow-xs"
                          : "text-muted hover:bg-surface-container-high hover:text-foreground"
                      }`
                }
                href={href}
              >
                {mobile && (
                  <span
                    className={`relative flex size-6 items-center justify-center ${
                      active
                        ? "after:absolute after:-bottom-1 after:left-1/2 after:h-0.5 after:w-4 after:-translate-x-1/2 after:rounded-full after:bg-white after:content-['']"
                        : ""
                    }`}
                  >
                    <Icon aria-hidden="true" size={20} strokeWidth={active ? 2.2 : 1.8} />
                  </span>
                )}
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
  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
      {/* ── Top Header ── */}
      <header className="sticky top-0 z-40 border-b border-outline-variant/40 bg-background/90 backdrop-blur-2xl">
        <div className="mx-auto flex h-15 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand + Desktop nav */}
          <div className="flex items-center gap-4 min-w-0">
            <Link
              aria-label="SiteSaathi home"
              className="flex shrink-0 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              href="/"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-white text-[#12131a] shadow-sm">
                <HardHat aria-hidden="true" size={19} strokeWidth={2} />
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-display text-[15px] font-bold tracking-tight text-foreground">
                  SiteSaathi
                </span>
                <span className="mt-0.5 hidden sm:block text-[11px] font-medium text-muted">
                  Voice-First AI Records
                </span>
              </span>
            </Link>

            <div className="hidden xl:block">
              <Navigation
                activeHref={activeHref}
                activeSiteId={activeSiteId}
                sites={sites}
              />
            </div>
          </div>

          {/* Right side: site picker + auth */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="hidden md:block">
              <SitePicker activeSiteId={activeSiteId} sites={sites} />
            </div>
            <div className="md:hidden">
              <SitePicker activeSiteId={activeSiteId} compact sites={sites} />
            </div>

            <div className="hidden lg:flex items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-foreground">
              <span className="size-2 rounded-full bg-primary animate-pulse" />
              <span>Voice Synced</span>
            </div>

            {authEnabled && (
              <form action={signOut}>
                <button
                  aria-label="Sign out"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-outline-variant/50 bg-surface px-3 text-xs font-semibold text-muted transition-colors hover:bg-surface-container-low hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary-container/60"
                  type="submit"
                >
                  <LogOut aria-hidden="true" size={15} />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </header>

      {/* ── Page content ── */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-28 pt-5 sm:px-6 sm:pt-7 md:pb-14 lg:px-8">
        <PageTransition>{children}</PageTransition>
        <footer className="mt-12 border-t border-outline-variant/40 pt-5 text-xs leading-5 text-muted flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>
            SiteSaathi keeps reported information distinct from human-confirmed
            site records.
          </span>
          <span className="font-mono text-[11px] text-outline">
            Voice-First Field Memory
          </span>
        </footer>
      </main>

      {/* ── Mobile Bottom Navigation ── */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant/50 bg-surface/95 px-1 pb-[max(env(safe-area-inset-bottom),8px)] pt-1 backdrop-blur-2xl xl:hidden">
        <Navigation
          activeHref={activeHref}
          activeSiteId={activeSiteId}
          mobile
          sites={sites}
        />
      </div>
    </div>
  );
}
