"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { signIn, type AuthActionState } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { ToastProvider } from "@/components/auth/toast-notification";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const initialActionState: AuthActionState = {};

export default function LoginPage() {
  return (
    <ToastProvider>
      <LoginForm />
    </ToastProvider>
  );
}

function LoginForm() {
  const [state, formAction, pending] = useActionState(
    signIn,
    initialActionState,
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({
    email: false,
    password: false,
  });

  const emailError =
    touched.email && !email
      ? "Enter your email address."
      : touched.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? "Enter a valid email address."
        : null;
  const passwordError =
    touched.password && !password ? "Enter your password." : null;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    setTouched({ email: true, password: true });

    if (emailError || passwordError) {
      e.preventDefault();
      if (emailError) {
        document.getElementById("login-email")?.focus();
      } else {
        document.getElementById("login-password")?.focus();
      }
      return;
    }
  }

  return (
    <AuthLayout variant="login" maxWidthClass="max-w-[460px]">
      <div className="flex items-start gap-3 mb-6">
        <Link
          href="/welcome"
          aria-label="Back"
          className="flex items-center justify-center size-10 rounded-lg border border-outline-variant/60 bg-surface-container-low text-foreground hover:bg-surface-container transition-colors"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
      </div>

      <div className="space-y-1 mb-6">
        <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
          Login to your account
        </h2>
        <p className="mt-1 text-sm text-muted leading-6">
          Continue your site management journey.
        </p>
      </div>

      <GoogleAuthButton
        className="w-full h-11 rounded-lg border border-outline-variant/60 bg-surface px-4 text-sm font-semibold text-foreground shadow-xs flex items-center justify-center gap-2 transition-all hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-primary-container focus-visible:outline-offset-2"
      />

      <div className="relative my-6 flex items-center justify-center">
        <div className="w-full h-px bg-surface-container-high" />
        <span className="absolute bg-surface px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
          or continue with email
        </span>
      </div>

      <form
        action={formAction}
        className="space-y-5"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email address</Label>
          <div className="relative">
            <Mail
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <Input
              id="login-email"
              name="email"
              type="email"
              placeholder="name@work-email.com"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              required
              disabled={pending}
              aria-invalid={emailError ? "true" : "false"}
              aria-describedby={emailError ? "login-email-error" : undefined}
              className="pl-10"
            />
          </div>
          {emailError && (
            <p id="login-email-error" className="text-xs text-danger" role="alert">
              {emailError}
            </p>
          )}
        </div>

        <PasswordInput
          id="login-password"
          name="password"
          label="Password"
          value={password}
          onChange={(v) => setPassword(v)}
          error={passwordError}
          disabled={pending}
          required
        />

        <div className="flex items-center justify-between">
          <Link
            href="/auth/forgot-password"
            className="text-xs font-semibold text-primary hover:underline transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        <div className="pt-1">
          <Button
            type="submit"
            className="w-full min-h-11"
            disabled={pending}
          >
            {pending ? "Signing in…" : "Login"}
          </Button>
        </div>
      </form>

      {(state.error || state.message) && (
        <div
          className={cn(
            "mt-6 rounded-lg border p-3 text-sm leading-6",
            state.error
              ? "border-danger/30 bg-error-container text-on-error-container"
              : "border-primary/25 bg-surface-container-low text-primary",
          )}
          role={state.error ? "alert" : "status"}
        >
          {state.error ?? state.message}
        </div>
      )}

      <p className="mt-7 text-center text-sm text-muted leading-6">
        Don&rsquo;t have an account?{" "}
        <Link
          href="/auth/signup"
          className="font-semibold text-primary hover:underline transition-colors"
        >
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}
