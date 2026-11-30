import "server-only";

const publicSupabaseUrl = "NEXT_PUBLIC_SUPABASE_URL";
const publicSupabaseKey = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";

export type SupabasePublicConfig = {
  url: string;
  publishableKey: string;
};

function validateUrl(name: string, value: string): void {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid URL.`);
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`${name} must use http or https.`);
  }
}

export function getSupabasePublicConfig(
  source: NodeJS.ProcessEnv = process.env,
): SupabasePublicConfig | null {
  const url = source[publicSupabaseUrl]?.trim();
  const publishableKey = source[publicSupabaseKey]?.trim();

  if (!url && !publishableKey) {
    return null;
  }

  if (!url || !publishableKey) {
    throw new Error(
      `${publicSupabaseUrl} and ${publicSupabaseKey} must be configured together.`,
    );
  }

  validateUrl(publicSupabaseUrl, url);

  return { url, publishableKey };
}

export function getAppUrl(
  source: NodeJS.ProcessEnv = process.env,
): string {
  const appUrl = source.APP_URL?.trim();

  if (!appUrl && source.NODE_ENV !== "production") {
    return "http://localhost:3000";
  }

  if (!appUrl) {
    throw new Error("APP_URL must be configured for production auth callbacks.");
  }

  validateUrl("APP_URL", appUrl);
  return new URL(appUrl).origin;
}

export function validateEnvironment(
  source: NodeJS.ProcessEnv = process.env,
): void {
  const supabaseConfig = getSupabasePublicConfig(source);
  const secretKey = source.SUPABASE_SECRET_KEY?.trim();
  const groqKey = source.GROQ_API_KEY?.trim();

  if (secretKey && !supabaseConfig) {
    throw new Error(
      `${publicSupabaseUrl} is required when SUPABASE_SECRET_KEY is configured.`,
    );
  }

  if (groqKey && groqKey.length < 20) {
    throw new Error("GROQ_API_KEY does not appear to be a valid API key.");
  }

  const appUrl = source.APP_URL?.trim();
  if (appUrl) {
    validateUrl("APP_URL", appUrl);
  } else if (supabaseConfig && source.NODE_ENV === "production") {
    throw new Error("APP_URL must be configured for production auth callbacks.");
  }

  for (const name of [
    "NEXT_PUBLIC_SUPABASE_SECRET_KEY",
    "NEXT_PUBLIC_GEMINI_API_KEY",
    "NEXT_PUBLIC_GROQ_API_KEY",
  ]) {
    if (source[name]?.trim()) {
      throw new Error(`${name} must not be exposed to the browser.`);
    }
  }
}
