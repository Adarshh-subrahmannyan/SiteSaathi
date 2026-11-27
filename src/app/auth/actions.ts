"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { getAppUrl, getSupabasePublicConfig } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  message?: string;
};

const emailSchema = z.string().trim().email();
const passwordSchema = z.string().min(8).max(128);
const signUpSchema = z.object({
  fullName: z.string().trim().max(120),
  email: emailSchema,
  password: passwordSchema,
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
      return { error: "Email or password is incorrect." };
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
  const parsed = signUpSchema.safeParse({
    fullName: parseFormValue(formData, "full_name"),
    email: parseFormValue(formData, "email"),
    password: parseFormValue(formData, "password"),
  });

  if (!parsed.success) {
    return {
      error:
        "Enter a valid email, a name of at most 120 characters, and a password with at least 8 characters.",
    };
  }

  if (!isConfigured()) {
    return unavailableState();
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.fullName },
        emailRedirectTo: new URL("/auth/callback", getAppUrl()).toString(),
      },
    });

    if (error) {
      return {
        error: "Unable to complete sign-up. Check the email and password requirements.",
      };
    }

    if (data.session) {
      redirect("/");
    }

    return {
      message: "If registration can proceed, check your email to continue.",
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
