import Image from "next/image";
import Link from "next/link";
import { AuthForm, type AuthMode } from "@/components/auth-form";

export function AuthPage({
  mode,
  configured,
}: {
  mode: AuthMode;
  configured: boolean;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10 sm:px-6">
      <div className="mb-7 flex flex-col items-center text-center">
        <Link
          aria-label="SiteSaathi home"
          className="flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
          href="/"
        >
          <Image
            alt=""
            height={40}
            priority
            src="/site-mark.svg"
            width={40}
          />
          <span className="text-base font-semibold tracking-[-0.025em] text-foreground">
            SiteSaathi
          </span>
        </Link>
        <p className="mt-3 text-sm text-muted">
          Site memory, made clear.
        </p>
      </div>
      <AuthForm configured={configured} mode={mode} />
      <p className="mt-6 max-w-sm text-center text-xs leading-5 text-muted">
        Site records are private to authorized team members. Sign-in is
        required before viewing site information.
      </p>
    </main>
  );
}
