import { NextResponse, type NextRequest } from "next/server";
import { getAppUrl, getSupabasePublicConfig } from "@/lib/env";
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
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/auth/login?error=callback", request.url));
  }

  const origin = getAppUrl();
  const path = getSafeRedirectPath(
    request.nextUrl.searchParams.get("next"),
    origin,
  );

  return NextResponse.redirect(new URL(path, origin));
}
