import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

const publicAuthPaths = new Set([
  "/auth/login",
  "/auth/signup",
  "/auth/forgot-password",
  "/auth/callback",
  "/welcome",
]);

function redirectWithCookies(
  url: URL,
  response: NextResponse,
): NextResponse {
  const redirectResponse = NextResponse.redirect(url);

  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });

  return redirectResponse;
}

export async function updateSession(request: NextRequest) {
  const config = getSupabasePublicConfig();

  if (!config) {
    if (publicAuthPaths.has(request.nextUrl.pathname)) {
      return NextResponse.next({ request });
    }

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/auth/login";
    loginUrl.search = "";
    return NextResponse.redirect(loginUrl);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(
    config.url,
    config.publishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  let user = null;

  try {
    const {
      data: { user: dataUser },
      error,
    } = await supabase.auth.getUser();

    user = dataUser ?? null;

    if (error) {
      throw new Error(`Unable to verify the Supabase session: ${error.message}`);
    }
  } catch {
    // No valid session: treat as unauthenticated. The redirect logic below
    // handles sending unauthenticated visitors to the login page.
    user = null;
  }

  const pathname = request.nextUrl.pathname;

  if (!user && !publicAuthPaths.has(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/auth/login";
    loginUrl.search = "";
    return redirectWithCookies(loginUrl, response);
  }

  if (user && publicAuthPaths.has(pathname) && pathname !== "/auth/callback") {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return redirectWithCookies(homeUrl, response);
  }

  return response;
}
