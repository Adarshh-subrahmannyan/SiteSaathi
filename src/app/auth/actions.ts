"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { getAppUrl, getSupabasePublicConfig } from "@/lib/env";
import { applyOnboardingSetup, type OnboardingMetadata } from "@/lib/onboarding";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  message?: string;
};

const emailSchema = z.string().trim().email();
const passwordSchema = z.string().min(8).max(128);
const signUpSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(["contractor", "site_supervisor"]).default("contractor"),
  siteAction: z.enum(["create", "join", "later"]).default("later"),
  siteName: z.string().trim().max(120).optional(),
  organizationName: z.string().trim().max(120).optional(),
  inviteCode: z.string().trim().max(32).optional(),
});
const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

function isConfigured(): boolean {
  return getSupabasePublicConfig() !== null;
}

function unavailableState(): AuthActionState {
  return {
    error:
      "Authentication is not configured. Add the Supabase URL and publishable key to the server environment.",
  };
}

function parseFormValue(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function networkFailureState(error: unknown): AuthActionState {
  if (error instanceof TypeError) {
    return {
      error: "The authentication service is unavailable. Try again shortly.",
    };
  }

  throw error;
}

function logAuthFailure(
  operation: "sign-in" | "sign-up" | "google-sign-in",
  error: { code?: string; status?: number },
): void {
  console.error(`Supabase ${operation} request failed`, {
    code: error.code ?? "unknown",
    status: error.status ?? "unknown",
  });
}

function displayAuthErrorCode(code?: string): string {
  return code && /^[a-z0-9_]+$/i.test(code) ? code : "unknown";
}

function signInErrorMessage(code?: string): string {
  switch (code) {
    case "email_not_confirmed":
      return "This account still requires email confirmation. Enable the Email provider and turn off Confirm email in Supabase Auth settings, then try signing in again.";
    case "user_banned":
      return "This account is currently disabled. Contact your site administrator.";
    case "over_request_rate_limit":
      return "There have been too many sign-in attempts. Wait a few minutes and try again.";
    case "email_provider_disabled":
      return "Email sign-in is disabled for this project. Contact the site administrator.";
    case "invalid_credentials":
    case "user_not_found":
    case undefined:
      return "Email or password is incorrect. If you just signed up, check your inbox (and spam folder) to confirm your account before signing in.";
    default:
      return `Supabase rejected sign-in (error code: ${displayAuthErrorCode(code)}). Try resetting your password or contact the site administrator.`;
  }
}

function signUpErrorMessage(code?: string): string {
  switch (code) {
    case "email_exists":
    case "user_already_exists":
      return "An account with this email already exists. Sign in or reset your password.";
    case "email_address_invalid":
      return "That email address is not valid. Check it and try again.";
    case "weak_password":
      return "This password does not meet the project's password policy. Choose a stronger password and try again.";
    case "signup_disabled":
    case "email_provider_disabled":
      return "Email sign-up is disabled for this project. Enable the Email provider in Supabase Auth settings. To skip verification for this MVP, leave the provider enabled and turn off Confirm email.";
    case "email_address_not_authorized":
      return "This project only allows sign-up from approved email addresses. Contact the site administrator.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many sign-up attempts were made. Wait a few minutes and try again.";
    case "redirect_to_not_allowed":
      return "The sign-up callback URL is not allowed. Add this app's callback URL to the Supabase Auth redirect URL allow list.";
    default:
      return `Supabase rejected sign-up (error code: ${displayAuthErrorCode(code)}). Check the email and password, then review the Supabase Auth logs.`;
  }
}

export async function signIn(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    email: parseFormValue(formData, "email"),
    password: parseFormValue(formData, "password"),
  });

  if (!parsed.success) {
    return { error: "Enter a valid email address and password." };
  }

  if (!isConfigured()) {
    return unavailableState();
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error) {
      logAuthFailure("sign-in", error);
      return { error: signInErrorMessage(error.code) };
    }

    redirect("/");
  } catch (error) {
    return networkFailureState(error);
  }
}

export async function signUp(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const rawRole = parseFormValue(formData, "role") || "contractor";
  const rawSiteAction = parseFormValue(formData, "site_action") || "later";
  const parsed = signUpSchema.safeParse({
    fullName: parseFormValue(formData, "full_name"),
    email: parseFormValue(formData, "email"),
    password: parseFormValue(formData, "password"),
    role: rawRole,
    siteAction: rawSiteAction,
    siteName: parseFormValue(formData, "site_name"),
    organizationName: parseFormValue(formData, "organization_name"),
    inviteCode: parseFormValue(formData, "invite_code"),
  });

  if (!parsed.success) {
    return {
      error:
        "Enter your full name, a valid email address, and a password with at least 8 characters.",
    };
  }

  if (parsed.data.siteAction === "create" && !parsed.data.siteName) {
    return { error: "Enter a site name to create your workspace." };
  }
  if (parsed.data.siteAction === "join" && !parsed.data.inviteCode) {
    return { error: "Enter an invite code to join a site." };
  }

  if (!isConfigured()) {
    return unavailableState();
  }

  const onboardingMeta: OnboardingMetadata = {
    full_name: parsed.data.fullName,
    role: parsed.data.role,
    onboarding_site_action: parsed.data.siteAction,
    onboarding_site_name: parsed.data.siteName || undefined,
    onboarding_organization_name: parsed.data.organizationName || undefined,
    onboarding_invite_code: parsed.data.inviteCode?.toUpperCase() || undefined,
    onboarding_completed: false,
  };

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: onboardingMeta,
        emailRedirectTo: new URL("/auth/callback", getAppUrl()).toString(),
      },
    });

    if (error) {
      logAuthFailure("sign-up", error);
      return { error: signUpErrorMessage(error.code) };
    }

    if (data.session && data.user) {
      const setup = await applyOnboardingSetup(supabase, data.user, onboardingMeta);
      if (setup.siteId) {
        redirect(`/sites/${setup.siteId}`);
      }
      redirect("/");
    }

    return {
      error:
        "Supabase created the account but did not sign you in. Make sure the Email provider is enabled and Confirm email is turned off in Supabase Auth settings. Then try signing in.",
    };
  } catch (error) {
    return networkFailureState(error);
  }
}

export async function requestPasswordReset(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = emailSchema.safeParse(parseFormValue(formData, "email"));

  if (!parsed.success) {
    return { error: "Enter a valid email address." };
  }

  if (!isConfigured()) {
    return unavailableState();
  }

  try {
    const supabase = await createSupabaseServerClient();
    const callbackUrl = new URL("/auth/callback", getAppUrl());
    callbackUrl.searchParams.set("next", "/auth/update-password");
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: callbackUrl.toString(),
    });

    if (error) {
      return {
        error: "Unable to request a password reset right now. Try again later.",
      };
    }

    return {
      message:
        "If an account exists for that email, password reset instructions will be sent.",
    };
  } catch (error) {
    return networkFailureState(error);
  }
}

export async function updatePassword(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = passwordSchema.safeParse(parseFormValue(formData, "password"));

  if (!parsed.success) {
    return {
      error: "Use a password with at least 8 characters and no more than 128.",
    };
  }

  if (!isConfigured()) {
    return unavailableState();
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({
      password: parsed.data,
    });

    if (error) {
      return { error: "Unable to update the password. Request a new reset link." };
    }

    redirect("/");
  } catch (error) {
    return networkFailureState(error);
  }
}

export async function signOut(): Promise<void> {
  if (!isConfigured()) {
    throw new Error("Cannot sign out because Supabase is not configured.");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(`Unable to sign out: ${error.message}`);
  }

  redirect("/auth/login");
}
