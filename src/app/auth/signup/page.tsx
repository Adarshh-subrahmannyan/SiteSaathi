import { AuthShell } from "@/components/auth-page";
import { SignupWizard } from "@/components/signup-wizard";
import { getSupabasePublicConfig } from "@/lib/env";

export default function SignupPage() {
  return (
    <AuthShell maxWidthClass="max-w-[460px]">
      <SignupWizard configured={getSupabasePublicConfig() !== null} />
    </AuthShell>
  );
}
