"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import {
  requestPasswordReset,
  signIn,
  signUp,
  updatePassword,
} from "@/app/auth/actions";
import type { AuthActionState } from "@/app/auth/actions";
import { AnimatedError } from "@/components/motion-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type AuthMode = "login" | "signup" | "forgot-password" | "update-password";

const actionByMode = {
  login: signIn,
  signup: signUp,
  "forgot-password": requestPasswordReset,
  "update-password": updatePassword,
};

const initialState: AuthActionState = {};

const textByMode: Record<
  AuthMode,
  { title: string; description: string; submit: string }
> = {
  login: {
    title: "Welcome back",
    description: "Sign in to continue to your site workspace.",
    submit: "Sign in",
  },
  signup: {
    title: "Create your account",
    description: "Start keeping your site updates in one trusted place.",
    submit: "Create account",
  },
  "forgot-password": {
    title: "Reset your password",
    description:
      "Enter your email and we’ll send reset instructions if an account exists.",
    submit: "Send reset instructions",
  },
  "update-password": {
    title: "Choose a new password",
    description: "Use at least 8 characters for your new password.",
    submit: "Update password",
  },
};

function validateEmailValue(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter an email address like name@company.com.";
  }
  return null;
}

function validatePasswordValue(value: string, minLen: number): string | null {
  if (!value) return "Enter your password.";
  if (value.length < minLen) {
    return `Use at least ${minLen} characters.`;
  }
  return null;
}

function AuthLinks({ mode }: { mode: AuthMode }) {
  if (mode === "login") {
    return (
      <div className="flex flex-col gap-3 text-center text-sm sm:flex-row sm:justify-between">
        <Link
          className="font-medium text-accent underline-offset-4 hover:underline"
          href="/auth/forgot-password"
        >
          Forgot password?
        </Link>
        <p className="text-muted">
          New to SiteSaathi?{" "}
          <Link
            className="font-medium text-accent underline-offset-4 hover:underline"
            href="/auth/signup"
          >
            Create an account
          </Link>
        </p>
      </div>
    );
  }

  if (mode === "signup") {
    return (
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          className="font-medium text-accent underline-offset-4 hover:underline"
          href="/auth/login"
        >
          Sign in
        </Link>
      </p>
    );
  }

  return (
    <p className="text-center text-sm text-muted">
      Remembered your password?{" "}
      <Link
        className="font-medium text-accent underline-offset-4 hover:underline"
        href="/auth/login"
      >
        Back to sign in
      </Link>
    </p>
  );
}

export function AuthForm({
  mode,
  configured,
}: {
  mode: AuthMode;
  configured: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    actionByMode[mode],
    initialState,
  );
  const copy = textByMode[mode];

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const minPasswordLength = mode === "login" ? 1 : 8;

  const emailError =
    touched.email || submittedOnce ? validateEmailValue(email) : null;
  const passwordError =
    touched.password || submittedOnce
      ? validatePasswordValue(password, minPasswordLength)
      : null;

  function markTouched(field: string) {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    setSubmittedOnce(true);
    const hasEmailErr =
      mode !== "update-password" && validateEmailValue(email) !== null;
    const hasPasswordErr =
      mode !== "forgot-password" &&
      validatePasswordValue(password, minPasswordLength) !== null;
    if (hasEmailErr || hasPasswordErr) {
      e.preventDefault();
      if (hasEmailErr) {
        document.getElementById("email")?.focus();
      } else if (hasPasswordErr) {
        document.getElementById("password")?.focus();
      }
    }
  }

  return (
    <div className="w-full max-w-[420px] rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-7 pb-24 sm:pb-7 shadow-xl shadow-slate-900/10">
      <div>
        <h1 className="text-xl font-semibold tracking-[-0.025em] text-foreground">
          {copy.title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">{copy.description}</p>
      </div>

      {!configured && (
        <div
          className="mt-5 rounded-md border border-warning/25 bg-warning/[0.08] p-3 text-sm leading-6 text-warning"
          role="status"
        >
          Authentication isn&apos;t connected yet. Configure the Supabase URL and
          publishable key to enable account access.
        </div>
      )}

      <form action={formAction} className="mt-6 space-y-4" noValidate onSubmit={handleSubmit}>
        {mode === "signup" && (
          <div className="space-y-1.5">
            <Label htmlFor="full_name">Full name</Label>
            <Input
              autoComplete="name"
              disabled={!configured || pending}
              enterKeyHint="next"
              id="full_name"
              name="full_name"
              onChange={(e) => setFullName(e.target.value)}
              value={fullName}
            />
          </div>
        )}

        {mode !== "update-password" && (
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              aria-describedby={emailError ? "email-error" : undefined}
              aria-invalid={emailError ? "true" : "false"}
              autoCapitalize="none"
              autoComplete="email"
              disabled={!configured || pending}
              enterKeyHint={mode === "forgot-password" ? "done" : "next"}
              id="email"
              name="email"
              onBlur={() => markTouched("email")}
              onChange={(e) => setEmail(e.target.value)}
              required
              spellCheck={false}
              type="email"
              value={email}
            />
            <AnimatedError id="email-error" message={emailError} />
          </div>
        )}

        {mode !== "forgot-password" && (
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                aria-describedby={passwordError ? "password-error" : undefined}
                aria-invalid={passwordError ? "true" : "false"}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                className="pr-11"
                disabled={!configured || pending}
                enterKeyHint="done"
                id="password"
                name="password"
                onBlur={() => markTouched("password")}
                onChange={(e) => setPassword(e.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded text-muted transition-colors hover:text-foreground"
                onClick={() => setShowPassword((v) => !v)}
                type="button"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" size={16} />
                ) : (
                  <Eye aria-hidden="true" size={16} />
                )}
              </button>
            </div>
            <AnimatedError id="password-error" message={passwordError} />
          </div>
        )}

        {(state.error || state.message) && (
          <div
            aria-live="polite"
            className={`animate-fade-in rounded-md border p-3 text-sm leading-6 ${
              state.error
                ? "border-danger/30 bg-danger/[0.08] text-danger"
                : "border-accent/25 bg-accent/[0.08] text-accent"
            }`}
            role={state.error ? "alert" : "status"}
          >
            {state.error ?? state.message}
          </div>
        )}

        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-full max-w-[420px] px-4 sm:static sm:bottom-auto sm:left-auto sm:translate-x-0 sm:px-0">
          <Button
            className="w-full shadow-lg shadow-background/60 sm:shadow-none min-h-11"
            disabled={!configured || pending}
            type="submit"
          >
            {pending ? "Please wait…" : copy.submit}
          </Button>
        </div>
      </form>

      <div className="mt-5 border-t border-outline-variant/45 pt-4">
        <AuthLinks mode={mode} />
      </div>
    </div>
  );
}
