"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { signUp, type AuthActionState } from "@/app/auth/actions";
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

export default function SignupPage() {
  return (
    <ToastProvider>
      <SignupForm />
    </ToastProvider>
  );
}

function SignupForm() {
  const [state, formAction, pending] = useActionState(
    signUp,
    initialActionState,
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState<{
    fullName: boolean;
    email: boolean;
    password: boolean;
    confirmPassword: boolean;
  }>({ fullName: false, email: false, password: false, confirmPassword: false });

  const fullNameError =
    touched.fullName && !fullName.trim() ? "Enter your full name." : null;
  const emailError =
    touched.email && !email
      ? "Enter your email address."
      : touched.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? "Enter a valid email address."
        : null;
  const passwordError =
    touched.password && !password
      ? "Enter a password."
      : touched.password && password.length < 8
        ? "Use at least 8 characters."
        : null;
  const confirmPasswordError =
    touched.confirmPassword && !confirmPassword
      ? "Confirm your password."
      : touched.confirmPassword && confirmPassword !== password
        ? "Passwords do not match."
        : null;

  const hasError =
    fullNameError || emailError || passwordError || confirmPasswordError;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    setTouched({
      fullName: true,
      email: true,
      password: true,
      confirmPassword: true,
    });

    if (hasError) {
      e.preventDefault();
      if (fullNameError) {
        document.getElementById("signup-full-name")?.focus();
      } else if (emailError) {
        document.getElementById("signup-email")?.focus();
      } else if (passwordError) {
        document.getElementById("signup-password")?.focus();
      } else {
        document.getElementById("signup-confirm-password")?.focus();
      }
      return;
    }
  }

  return (
    <AuthLayout variant="signup" maxWidthClass="max-w-[460px]">
      <div className="flex items-start gap-3 mb-6">
        <Link
          href="/auth/login"
          aria-label="Back"
          className="flex items-center justify-center size-10 rounded-lg border border-outline-variant/60 bg-surface-container-low text-foreground hover:bg-surface-container transition-colors"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </Link>
      </div>

      <div className="space-y-1 mb-6">
        <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
          Create your account
        </h2>
        <p className="mt-1 text-sm text-muted leading-6">
          Get started with SiteSaathi in a few steps.
        </p>
      </div>

      <GoogleAuthButton
        className="w-full h-11 rounded-lg border border-outline-variant/60 bg-surface px-4 text-sm font-semibold text-foreground shadow-xs flex items-center justify-center gap-2 transition-all hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-primary-container focus-visible:outline-offset-2"
      />

      <div className="relative my-6 flex items-center justify-center">
        <div className="w-full h-px bg-surface-container-high" />
        <span className="absolute bg-surface px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
          or register with email
        </span>
      </div>

      <form
        action={formAction}
        className="space-y-5"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="space-y-1.5">
          <Label htmlFor="signup-full-name">Full name</Label>
          <Input
            id="signup-full-name"
            name="full_name"
            type="text"
            placeholder="Alex Morgan"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
            required
            disabled={pending}
            aria-invalid={fullNameError ? "true" : "false"}
            aria-describedby={fullNameError ? "signup-full-name-error" : undefined}
          />
          {fullNameError && (
            <p id="signup-full-name-error" className="text-xs text-danger" role="alert">
              {fullNameError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="signup-email">Email address</Label>
          <div className="relative">
            <Mail
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <Input
              id="signup-email"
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
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "signup-email-error" : undefined}
              className="pl-10"
            />
          </div>
          {emailError && (
            <p id="signup-email-error" className="text-xs text-danger" role="alert">
              {emailError}
            </p>
          )}
        </div>

        <PasswordInput
          id="signup-password"
          name="password"
          label="Create password"
          value={password}
          onChange={(v) => setPassword(v)}
          error={passwordError}
          disabled={pending}
          required
        />

        <PasswordInput
          id="signup-confirm-password"
          name="password_confirmation"
          label="Confirm password"
          value={confirmPassword}
          onChange={(v) => setConfirmPassword(v)}
          error={confirmPasswordError}
          disabled={pending}
          required
        />

        <div className="pt-1">
          <Button
            type="submit"
            className="w-full min-h-11"
            disabled={pending || !!hasError}
          >
            {pending ? "Creating account…" : "Sign Up"}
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
        Already have an account?{" "}
        <Link
          href="/auth/login"
          className="font-semibold text-primary hover:underline transition-colors"
        >
          Login
        </Link>
      </p>
    </AuthLayout>
  );
}
