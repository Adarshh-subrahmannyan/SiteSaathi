import { AuthPage } from "@/components/auth-page";
import { getSupabasePublicConfig } from "@/lib/env";

export default function UpdatePasswordPage() {
  return (
    <AuthPage
      configured={getSupabasePublicConfig() !== null}
      mode="update-password"
    />
  );
}
