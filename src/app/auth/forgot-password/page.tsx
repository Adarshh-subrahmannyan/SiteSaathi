import { AuthPage } from "@/components/auth-page";
import { getSupabasePublicConfig } from "@/lib/env";

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      configured={getSupabasePublicConfig() !== null}
      mode="forgot-password"
    />
  );
}
