import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export type OnboardingMetadata = {
  full_name?: string;
  role?: "contractor" | "site_supervisor";
  onboarding_site_action?: "create" | "join" | "later";
  onboarding_site_name?: string;
  onboarding_organization_name?: string;
  onboarding_invite_code?: string;
  onboarding_completed?: boolean;
};

export async function applyOnboardingSetup(
  supabase: SupabaseClient<Database>,
  user: User,
  overrideMeta?: OnboardingMetadata,
): Promise<{
  siteId?: string;
  warning?: string;
}> {
  const meta = (overrideMeta ?? user.user_metadata ?? {}) as OnboardingMetadata;
  if (meta.onboarding_completed) {
    return {};
  }

  const action = meta.onboarding_site_action;
  if (!action || action === "later") {
    return {};
  }

  if (action === "create") {
    const siteName = meta.onboarding_site_name?.trim();
    if (!siteName) {
      return {};
    }

    const orgName =
      meta.onboarding_organization_name?.trim() ||
      (meta.full_name?.trim() ? `${meta.full_name.trim()} Team` : `${siteName} Team`);

    const { data: site, error } = await supabase.rpc(
      "create_site_with_organization",
      {
        site_name: siteName.slice(0, 120),
        target_organization_id: null,
        new_organization_name: orgName.slice(0, 120),
      },
    );

    if (error || !site) {
      return {
        warning:
          "Your account was created, but the initial site could not be saved yet. You can create your site from the dashboard.",
      };
    }

    await supabase.auth.updateUser({
      data: { onboarding_completed: true },
    });

    return { siteId: site.id };
  }

  if (action === "join") {
    const inviteCode = meta.onboarding_invite_code?.trim().toUpperCase();
    if (!inviteCode) {
      return {};
    }

    const { data: siteId, error } = await supabase.rpc("accept_site_invite", {
      invite_code: inviteCode,
    });

    if (error || !siteId) {
      return {
        warning:
          "Your account was created, but that invite code could not be verified right now. Ask your site manager for access or enter a new code later.",
      };
    }

    await supabase.auth.updateUser({
      data: { onboarding_completed: true },
    });

    return { siteId };
  }

  return {};
}
