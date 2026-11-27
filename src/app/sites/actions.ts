"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SiteActionState = {
  error?: string;
  updatedStatus?: "reported" | "documented" | "confirmed" | "disputed";
  updatedAt?: number;
};

function readFormValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

const siteSchema = z.object({
  name: z.string().trim().min(1).max(120),
  organizationId: z.union([z.literal(""), z.string().uuid()]),
  organizationName: z.string().trim().max(120),
});

export async function createSite(
  _previousState: SiteActionState,
  formData: FormData,
): Promise<SiteActionState> {
  const parsed = siteSchema.safeParse({
    name: readFormValue(formData, "name"),
    organizationId: readFormValue(formData, "organization_id"),
    organizationName: readFormValue(formData, "organization_name"),
  });

  if (!parsed.success) {
    return { error: "Enter a site name and a valid organization." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }
  if (!userData.user) {
    redirect("/auth/login");
  }

  const { data: site, error } = await supabase.rpc(
    "create_site_with_organization",
    {
      site_name: parsed.data.name,
      target_organization_id: parsed.data.organizationId || null,
      new_organization_name: parsed.data.organizationName || null,
    },
  );

  if (error) {
    return {
      error:
        "Unable to create the site. Check your organization access and try again.",
    };
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  redirect(`/sites/${site.id}`);
}

const updateSchema = z.object({
  siteId: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  details: z.string().trim().min(1).max(5000),
  occurredOn: z.iso.date(),
});

export async function createSiteUpdate(
  _previousState: SiteActionState,
  formData: FormData,
): Promise<SiteActionState> {
  const parsed = updateSchema.safeParse({
    siteId: readFormValue(formData, "site_id"),
    title: readFormValue(formData, "title"),
    details: readFormValue(formData, "details"),
    occurredOn: readFormValue(formData, "occurred_on"),
  });

  if (!parsed.success) {
    return { error: "Complete each field with valid update details." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }
  if (!userData.user) {
    redirect("/auth/login");
  }

  const { error } = await supabase.from("site_events").insert({
    site_id: parsed.data.siteId,
    created_by: userData.user.id,
    title: parsed.data.title,
    details: parsed.data.details,
    occurred_on: parsed.data.occurredOn,
  });

  if (error) {
    return {
      error:
        "Unable to save this update. Confirm that you have access to the selected site and try again.",
    };
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath(`/sites/${parsed.data.siteId}`);
  redirect(`/sites/${parsed.data.siteId}`);
}

const statusSchema = z.object({
  eventId: z.string().uuid(),
  siteId: z.string().uuid(),
  status: z.enum(["reported", "documented", "confirmed", "disputed"]),
  note: z.string().trim().max(1000),
});

export async function changeUpdateStatus(
  _previousState: SiteActionState,
  formData: FormData,
): Promise<SiteActionState> {
  const parsed = statusSchema.safeParse({
    eventId: readFormValue(formData, "event_id"),
    siteId: readFormValue(formData, "site_id"),
    status: readFormValue(formData, "status"),
    note: readFormValue(formData, "note"),
  });

  if (!parsed.success || (parsed.data.status === "disputed" && !parsed.data.note)) {
    return {
      error:
        "Choose a valid status. A short reason is required when disputing an update.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }
  if (!userData.user) {
    redirect("/auth/login");
  }

  const { error } = await supabase.rpc("change_site_event_status", {
    target_event_id: parsed.data.eventId,
    new_status: parsed.data.status,
    change_note: parsed.data.note || null,
  });

  if (error) {
    return {
      error:
        "Unable to change this update’s status. You may not have permission to review it.",
    };
  }

  revalidatePath("/");
  revalidatePath("/timeline");
  revalidatePath(`/sites/${parsed.data.siteId}`);
  return {
    updatedStatus: parsed.data.status,
    updatedAt: Date.now(),
  };
}

const inviteSchema = z.object({
  siteId: z.string().uuid(),
  role: z.enum(["site_supervisor", "member"]),
});

export async function createSiteInvite(
  _previousState: SiteActionState,
  formData: FormData,
): Promise<SiteActionState> {
  const parsed = inviteSchema.safeParse({
    siteId: readFormValue(formData, "site_id"),
    role: readFormValue(formData, "role") || "member",
  });

  if (!parsed.success) {
    return { error: "Select a valid site and member role." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(`Unable to verify the current user: ${userError.message}`);
  }
  if (!userData.user) {
    redirect("/auth/login");
  }

  const code = `SITE-${randomBytes(3).toString("hex").toUpperCase()}`;
  const { error } = await supabase.from("site_invites").insert({
    site_id: parsed.data.siteId,
    code,
    role: parsed.data.role,
    created_by: userData.user.id,
  });

  if (error) {
    return {
      error:
        "Unable to generate an invite code right now. Ensure site invite migrations are applied.",
    };
  }

  revalidatePath(`/sites/${parsed.data.siteId}`);
  return {};
}

const revokeInviteSchema = z.object({
  inviteId: z.string().uuid(),
  siteId: z.string().uuid(),
});

export async function revokeSiteInvite(formData: FormData): Promise<void> {
  const parsed = revokeInviteSchema.safeParse({
    inviteId: readFormValue(formData, "invite_id"),
    siteId: readFormValue(formData, "site_id"),
  });

  if (!parsed.success) {
    return;
  }

  const supabase = await createSupabaseServerClient();
  await supabase
    .from("site_invites")
    .delete()
    .eq("id", parsed.data.inviteId)
    .eq("site_id", parsed.data.siteId);

  revalidatePath(`/sites/${parsed.data.siteId}`);
}
