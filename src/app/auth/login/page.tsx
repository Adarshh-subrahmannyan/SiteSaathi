import { AuthPage } from "@/components/auth-page";
import { getSupabasePublicConfig } from "@/lib/env";

export default function LoginPage() {
  return (
    <AuthPage
      configured={getSupabasePublicConfig() !== null}
      mode="login"
    />
  );
}
