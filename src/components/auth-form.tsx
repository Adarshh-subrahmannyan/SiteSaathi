"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  requestPasswordReset,
  signIn,
  signUp,
  updatePassword,
} from "@/app/auth/actions";
import type { AuthActionState } from "@/app/auth/actions";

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
    description: "Enter your email and we’ll send reset instructions if an account exists.",
    submit: "Send reset instructions",
  },
  "update-password": {
    title: "Choose a new password",
    description: "Use at least 8 characters for your new password.",
    submit: "Update password",
  },
};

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

function Field({
  id,
  label,
  type = "text",
  autoComplete,
  disabled,
}: {
  id: string;
  label: string;
  type?: "email" | "password" | "text";
  autoComplete: string;
  disabled: boolean;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-foreground" htmlFor={id}>
        {label}
      </label>
      <input
        autoComplete={autoComplete}
        className="min-h-11 w-full rounded-md border border-white/[0.1] bg-[#111b23] px-3 text-sm text-foreground outline-none placeholder:text-muted/70 focus:border-accent/70 focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        id={id}
        name={id}
        required={id !== "full_name"}
        type={type}
      />
    </div>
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

  return (
    <div className="w-full max-w-[420px] rounded-lg border border-white/[0.08] bg-surface p-5 shadow-xl shadow-black/10 sm:p-7">
      <div>
        <h1 className="text-xl font-semibold tracking-[-0.025em] text-foreground">
          {copy.title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">{copy.description}</p>
      </div>

      {!configured && (
        <div
          className="mt-5 rounded-md border border-warning/20 bg-warning/[0.07] p-3 text-sm leading-6 text-warning"
          role="status"
        >
          Authentication isn’t connected yet. Configure the Supabase URL and
          publishable key to enable account access.
        </div>
      )}

      <form action={formAction} className="mt-6 space-y-4">
        {mode === "signup" && (
          <Field
            autoComplete="name"
            disabled={!configured || pending}
            id="full_name"
            label="Full name"
          />
        )}
        {mode !== "update-password" && (
          <Field
            autoComplete="email"
            disabled={!configured || pending}
            id="email"
            label="Email"
            type="email"
          />
        )}
        {mode !== "forgot-password" && (
          <Field
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            disabled={!configured || pending}
            id="password"
            label={mode === "login" ? "Password" : "Password"}
            type="password"
          />
        )}

        {(state.error || state.message) && (
          <div
            aria-live="polite"
            className={`rounded-md border p-3 text-sm leading-6 ${state.error ? "border-danger/25 bg-danger/[0.07] text-danger" : "border-accent/20 bg-accent/[0.07] text-accent"}`}
            role={state.error ? "alert" : "status"}
          >
            {state.error ?? state.message}
          </div>
        )}

        <button
          className="flex min-h-11 w-full items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-[#10231d] transition-colors hover:bg-[#8de2c2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!configured || pending}
          type="submit"
        >
          {pending ? "Please wait…" : copy.submit}
        </button>
      </form>

      <div className="mt-5 border-t border-white/[0.07] pt-4">
        <AuthLinks mode={mode} />
      </div>
    </div>
  );
}
