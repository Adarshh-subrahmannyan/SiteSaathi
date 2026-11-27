import { NextResponse, type NextRequest } from "next/server";
import { getAppUrl, getSupabasePublicConfig } from "@/lib/env";
import { applyOnboardingSetup } from "@/lib/onboarding";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function getSafeRedirectPath(value: string | null, origin: string): string {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }

  const destination = new URL(value, origin);
  return destination.origin === origin
    ? `${destination.pathname}${destination.search}${destination.hash}`
    : "/";
}

export async function GET(request: NextRequest) {
  const config = getSupabasePublicConfig();
  const code = request.nextUrl.searchParams.get("code");

  if (!config || !code) {
    return NextResponse.redirect(new URL("/auth/login?error=callback", request.url));
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/auth/login?error=callback", request.url));
  }

  const origin = getAppUrl();
  const requestedNext = request.nextUrl.searchParams.get("next");
  let path = getSafeRedirectPath(requestedNext, origin);

  if (!requestedNext && data.user) {
    const setup = await applyOnboardingSetup(supabase, data.user);
    if (setup.siteId) {
      path = `/sites/${setup.siteId}`;
    }
  }

  return NextResponse.redirect(new URL(path, origin));
}
