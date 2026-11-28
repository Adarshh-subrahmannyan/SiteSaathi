"use client";

/**
 * SignupWizard — 3-step account creation flow using shadcn-style primitives + Motion.
 *
 * Step 1 — Account : full name, email, password
 * Step 2 — Role    : contractor or site supervisor (large selectable cards)
 * Step 3 — Site    : create a new site, join with invite code, or set up later
 */

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  ChevronLeft,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Plus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { signUp, type AuthActionState } from "@/app/auth/actions";
import { AnimatedError } from "@/components/motion-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const TOTAL_STEPS = 3;
const STEP_NAMES = ["Account", "Role", "Site"] as const;
const initialActionState: AuthActionState = {};

type Role = "contractor" | "site_supervisor";
type SiteAction = "create" | "join" | "later";

interface WizardState {
  fullName: string;
  email: string;
  password: string;
  role: Role | null;
  siteAction: SiteAction;
  siteName: string;
  organizationName: string;
  inviteCode: string;
}

const initialWizard: WizardState = {
  fullName: "",
  email: "",
  password: "",
  role: null,
  siteAction: "create",
  siteName: "",
  organizationName: "",
  inviteCode: "",
};

const stepVariants = {
  enter: (direction: "forward" | "back") => ({
    x: direction === "forward" ? 28 : -28,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: "forward" | "back") => ({
    x: direction === "forward" ? -28 : 28,
    opacity: 0,
  }),
};

function ProgressBar({ step }: { step: number }) {
  const pct = Math.round((step / TOTAL_STEPS) * 100);
  return (
    <div aria-label="Registration progress" className="space-y-2.5">
      <div className="flex items-center justify-between text-xs font-medium text-muted">
        <span>
          Step {step} of {TOTAL_STEPS}
        </span>
        <span className="text-foreground">{STEP_NAMES[step - 1]}</span>
      </div>

      {/* Animated width progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
        <motion.div
          animate={{ width: `${pct}%` }}
          className="h-full rounded-full bg-accent"
          initial={false}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      {/* Step dots */}
      <ol className="flex items-center justify-between gap-2">
        {STEP_NAMES.map((label, idx) => {
          const stepNumber = idx + 1;
          const active = stepNumber === step;
          const completed = stepNumber < step;
          return (
            <li
              aria-current={active ? "step" : undefined}
              className="flex flex-1 items-center gap-1.5 text-[11px]"
              key={label}
            >
              <motion.span
                animate={{
                  scale: active ? 1.08 : 1,
                  backgroundColor:
                    completed || active
                      ? "var(--accent)"
                      : "rgba(255,255,255,0.1)",
                  color: completed || active ? "#10231d" : "var(--muted)",
                }}
                className="flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                transition={{ duration: 0.2 }}
              >
                {completed ? <Check aria-hidden="true" size={11} /> : stepNumber}
              </motion.span>
              <span
                className={
                  active
                    ? "font-semibold text-foreground"
                    : completed
                      ? "text-accent"
                      : "text-muted"
                }
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function RoleCard({
  selected,
  onClick,
  icon: Icon,
  title,
  description,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <button
      aria-pressed={selected}
      className={`flex w-full items-start gap-4 rounded-lg border p-4 text-left transition-colors motion-safe:active:scale-[0.98] ${
        selected
          ? "border-accent/60 bg-accent/[0.08] ring-2 ring-accent/20"
          : "border-outline-variant/65 bg-elevated hover:border-primary/40 hover:bg-surface-container-low"
      }`}
      onClick={onClick}
      type="button"
    >
      <span
        className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-md border ${
          selected
            ? "border-accent/30 bg-accent/[0.15] text-accent"
            : "border-outline-variant/65 bg-surface text-muted"
        }`}
      >
        <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block text-sm font-semibold ${selected ? "text-accent" : "text-foreground"}`}
        >
          {title}
        </span>
        <span className="mt-1 block text-xs leading-5 text-muted">
          {description}
        </span>
      </span>
    </button>
  );
}

export function SignupWizard({ configured }: { configured: boolean }) {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [wizard, setWizard] = useState<WizardState>(initialWizard);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [stepError, setStepError] = useState("");
  const [state, formAction, pending] = useActionState(
    signUp,
    initialActionState,
  );
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (step > 1) {
      stepHeadingRef.current?.focus();
    }
  }, [step]);

  function patch(update: Partial<WizardState>) {
    setWizard((prev) => ({ ...prev, ...update }));
  }

  function markTouched(field: string) {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }

  const nameError =
    touched.fullName && !wizard.fullName.trim()
      ? "Enter your full name."
      : null;
  const emailError =
    touched.email &&
    (!wizard.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wizard.email.trim()))
      ? "Enter a valid email address like name@company.com."
      : null;
  const passwordError =
    touched.password && wizard.password.length < 8
      ? "Use at least 8 characters."
      : null;

  function handleStep1Next() {
    setTouched((prev) => ({
      ...prev,
      fullName: true,
      email: true,
      password: true,
    }));

    if (
      !wizard.fullName.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wizard.email.trim()) ||
      wizard.password.length < 8
    ) {
      setStepError("Fix the highlighted fields before continuing.");
      return;
    }

    setStepError("");
    setDirection("forward");
    setStep(2);
  }

  function handleStep2Next() {
    if (!wizard.role) {
      setStepError("Select a role to continue.");
      return;
    }
    setStepError("");
    setDirection("forward");
    setStep(3);
  }

  function handleBack() {
    setStepError("");
    setDirection("back");
    setStep((s) => Math.max(1, s - 1));
  }

  function handleFinalSubmit() {
    if (wizard.siteAction === "create" && !wizard.siteName.trim()) {
      setTouched((prev) => ({ ...prev, siteName: true }));
      setStepError("Enter a name for your site.");
      return;
    }
    if (wizard.siteAction === "join" && !wizard.inviteCode.trim()) {
      setTouched((prev) => ({ ...prev, inviteCode: true }));
      setStepError("Enter the invite code from your site manager.");
      return;
    }
    setStepError("");
    formRef.current?.requestSubmit();
  }

  const siteNameError =
    touched.siteName && wizard.siteAction === "create" && !wizard.siteName.trim()
      ? "Enter a site name."
      : null;
  const inviteCodeError =
    touched.inviteCode &&
    wizard.siteAction === "join" &&
    !wizard.inviteCode.trim()
      ? "Enter an invite code."
      : null;

  return (
    <div className="w-full max-w-[460px] rounded-lg border border-outline-variant/45 bg-surface p-5 sm:p-7 pb-24 sm:pb-7 shadow-xl shadow-slate-900/10">
      <div className="mb-5">
        <h1 className="text-xl font-semibold tracking-[-0.025em] text-foreground">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-muted">
          Set up your role and site workspace in three quick steps.
        </p>
      </div>

      <div className="mb-6">
        <ProgressBar step={step} />
      </div>

      {!configured && (
        <div
          className="mb-5 rounded-md border border-warning/25 bg-warning/[0.08] p-3 text-sm leading-6 text-warning"
          role="status"
        >
          Authentication isn&apos;t connected yet. Configure Supabase URL and
          publishable key to create accounts.
        </div>
      )}

      {/* Hidden form submitting full onboarding state to signUp server action */}
      <form action={formAction} ref={formRef}>
        <input name="full_name" type="hidden" value={wizard.fullName} />
        <input name="email" type="hidden" value={wizard.email} />
        <input name="password" type="hidden" value={wizard.password} />
        <input name="role" type="hidden" value={wizard.role ?? "contractor"} />
        <input name="site_action" type="hidden" value={wizard.siteAction} />
        <input name="site_name" type="hidden" value={wizard.siteName} />
        <input
          name="organization_name"
          type="hidden"
          value={wizard.organizationName}
        />
        <input name="invite_code" type="hidden" value={wizard.inviteCode} />
      </form>

      <div className="overflow-hidden">
        <AnimatePresence custom={direction} initial={false} mode="wait">
          {step === 1 && (
            <motion.div
              animate="center"
              className="space-y-4"
              custom={direction}
              exit="exit"
              initial="enter"
              key="step-1"
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              variants={stepVariants}
            >
              <h2
                className="sr-only outline-none"
                ref={stepHeadingRef}
                tabIndex={-1}
              >
                Step 1: Account details
              </h2>

              <div className="space-y-1.5">
                <Label htmlFor="wizard-full-name">Full name</Label>
                <Input
                  aria-describedby={nameError ? "wizard-name-error" : undefined}
                  aria-invalid={nameError ? "true" : "false"}
                  autoComplete="name"
                  disabled={!configured || pending}
                  enterKeyHint="next"
                  id="wizard-full-name"
                  onBlur={() => markTouched("fullName")}
                  onChange={(e) => patch({ fullName: e.target.value })}
                  placeholder="e.g. Rajesh Nair"
                  required
                  value={wizard.fullName}
                />
                <AnimatedError id="wizard-name-error" message={nameError} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wizard-email">Email</Label>
                <Input
                  aria-describedby={emailError ? "wizard-email-error" : undefined}
                  aria-invalid={emailError ? "true" : "false"}
                  autoCapitalize="none"
                  autoComplete="email"
                  disabled={!configured || pending}
                  enterKeyHint="next"
                  id="wizard-email"
                  onBlur={() => markTouched("email")}
                  onChange={(e) => patch({ email: e.target.value })}
                  placeholder="you@example.com"
                  required
                  spellCheck={false}
                  type="email"
                  value={wizard.email}
                />
                <AnimatedError id="wizard-email-error" message={emailError} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wizard-password">Password</Label>
                <p className="text-xs text-muted" id="wizard-password-hint">
                  At least 8 characters.
                </p>
                <div className="relative">
                  <Input
                    aria-describedby={
                      passwordError
                        ? "wizard-password-hint wizard-password-error"
                        : "wizard-password-hint"
                    }
                    aria-invalid={passwordError ? "true" : "false"}
                    autoComplete="new-password"
                    className="pr-11"
                    disabled={!configured || pending}
                    enterKeyHint="next"
                    id="wizard-password"
                    onBlur={() => markTouched("password")}
                    onChange={(e) => patch({ password: e.target.value })}
                    required
                    type={showPassword ? "text" : "password"}
                    value={wizard.password}
                  />
                  <button
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded text-muted transition-colors hover:text-foreground"
                    onClick={() => setShowPassword((v) => !v)}
                    type="button"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" size={16} />
                    ) : (
                      <Eye aria-hidden="true" size={16} />
                    )}
                  </button>
                </div>
                <AnimatedError
                  id="wizard-password-error"
                  message={passwordError}
                />
              </div>

              {(stepError || state.error) && (
                <p
                  className="rounded-md border border-danger/30 bg-danger/[0.08] p-3 text-sm text-danger"
                  role="alert"
                >
                  {stepError || state.error}
                </p>
              )}

              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-full max-w-[460px] px-4 sm:static sm:bottom-auto sm:left-auto sm:translate-x-0 sm:px-0 pt-1">
                <Button
                  className="w-full shadow-lg shadow-background/60 sm:shadow-none min-h-11"
                  disabled={!configured || pending}
                  onClick={handleStep1Next}
                >
                  Continue to role
                </Button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              animate="center"
              className="space-y-4"
              custom={direction}
              exit="exit"
              initial="enter"
              key="step-2"
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              variants={stepVariants}
            >
              <div>
                <h2
                  className="text-sm font-semibold text-foreground outline-none"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                >
                  How do you work on site?
                </h2>
                <p className="mt-1 text-xs leading-5 text-muted">
                  Pick the role that fits your work. You can join additional
                  sites later.
                </p>
              </div>

              <div className="space-y-3">
                <RoleCard
                  description="I oversee projects or teams — creating sites, organizing records, and reviewing updates."
                  icon={HardHat}
                  onClick={() => {
                    patch({ role: "contractor" });
                    setStepError("");
                  }}
                  selected={wizard.role === "contractor"}
                  title="Contractor"
                />
                <RoleCard
                  description="I manage daily work on site — recording voice updates, checking deliveries, and confirming entries."
                  icon={Building2}
                  onClick={() => {
                    patch({ role: "site_supervisor" });
                    setStepError("");
                  }}
                  selected={wizard.role === "site_supervisor"}
                  title="Site supervisor"
                />
              </div>

              {stepError && (
                <p
                  className="rounded-md border border-danger/30 bg-danger/[0.08] p-3 text-sm text-danger"
                  role="alert"
                >
                  {stepError}
                </p>
              )}

              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-full max-w-[460px] px-4 sm:static sm:bottom-auto sm:left-auto sm:translate-x-0 sm:px-0 pt-1 flex gap-3">
                <Button onClick={handleBack} variant="outline" className="min-h-11">
                  <ChevronLeft aria-hidden="true" size={16} />
                  Back
                </Button>
                <Button className="flex-1 min-h-11" onClick={handleStep2Next}>
                  Continue to site
                </Button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              animate="center"
              className="space-y-4"
              custom={direction}
              exit="exit"
              initial="enter"
              key="step-3"
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              variants={stepVariants}
            >
              <div>
                <h2
                  className="text-sm font-semibold text-foreground outline-none"
                  ref={stepHeadingRef}
                  tabIndex={-1}
                >
                  Connect your first site
                </h2>
                <p className="mt-1 text-xs leading-5 text-muted">
                  Start a new site workspace, join an active site with an invite
                  code, or skip for now.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  aria-pressed={wizard.siteAction === "create"}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    wizard.siteAction === "create"
                      ? "border-accent/60 bg-accent/[0.08] text-foreground ring-2 ring-accent/20"
                      : "border-outline-variant/65 bg-elevated text-muted hover:border-primary/40"
                  }`}
                  onClick={() => {
                    patch({ siteAction: "create" });
                    setStepError("");
                  }}
                  type="button"
                >
                  <Plus
                    aria-hidden="true"
                    className={
                      wizard.siteAction === "create"
                        ? "text-accent"
                        : "text-muted"
                    }
                    size={16}
                  />
                  <span className="mt-2 block text-sm font-semibold text-foreground">
                    Create a site
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Start a new site record.
                  </span>
                </button>

                <button
                  aria-pressed={wizard.siteAction === "join"}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    wizard.siteAction === "join"
                      ? "border-accent/60 bg-accent/[0.08] text-foreground ring-2 ring-accent/20"
                      : "border-outline-variant/65 bg-elevated text-muted hover:border-primary/40"
                  }`}
                  onClick={() => {
                    patch({ siteAction: "join" });
                    setStepError("");
                  }}
                  type="button"
                >
                  <KeyRound
                    aria-hidden="true"
                    className={
                      wizard.siteAction === "join" ? "text-accent" : "text-muted"
                    }
                    size={16}
                  />
                  <span className="mt-2 block text-sm font-semibold text-foreground">
                    Join with code
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    Use an invite code.
                  </span>
                </button>
              </div>

              {wizard.siteAction === "create" && (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <Label htmlFor="wizard-site-name">Site name</Label>
                    <Input
                      aria-describedby={
                        siteNameError ? "wizard-site-error" : undefined
                      }
                      aria-invalid={siteNameError ? "true" : "false"}
                      enterKeyHint="next"
                      id="wizard-site-name"
                      onBlur={() => markTouched("siteName")}
                      onChange={(e) => patch({ siteName: e.target.value })}
                      placeholder="e.g. Greenfield Villa #12"
                      value={wizard.siteName}
                    />
                    <AnimatedError
                      id="wizard-site-error"
                      message={siteNameError}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wizard-org-name">
                      Team or company name (optional)
                    </Label>
                    <Input
                      autoComplete="organization"
                      enterKeyHint="done"
                      id="wizard-org-name"
                      onChange={(e) =>
                        patch({ organizationName: e.target.value })
                      }
                      placeholder="e.g. Apex Residential Builders"
                      value={wizard.organizationName}
                    />
                  </div>
                </div>
              )}

              {wizard.siteAction === "join" && (
                <div className="space-y-1.5 pt-1">
                  <Label htmlFor="wizard-invite-code">Invite code</Label>
                  <Input
                    aria-describedby={
                      inviteCodeError ? "wizard-invite-error" : undefined
                    }
                    aria-invalid={inviteCodeError ? "true" : "false"}
                    autoCapitalize="characters"
                    enterKeyHint="done"
                    id="wizard-invite-code"
                    onBlur={() => markTouched("inviteCode")}
                    onChange={(e) =>
                      patch({ inviteCode: e.target.value.toUpperCase() })
                    }
                    placeholder="e.g. SITE-8F3K2P"
                    spellCheck={false}
                    value={wizard.inviteCode}
                  />
                  <AnimatedError
                    id="wizard-invite-error"
                    message={inviteCodeError}
                  />
                </div>
              )}

              <button
                className={`w-full rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                  wizard.siteAction === "later"
                    ? "border-accent/50 bg-accent/[0.08] text-accent"
                    : "border-outline-variant/45 bg-transparent text-muted hover:text-foreground"
                }`}
                onClick={() => {
                  patch({ siteAction: "later" });
                  setStepError("");
                }}
                type="button"
              >
                {wizard.siteAction === "later"
                  ? "Selected: Set up a site after signing in"
                  : "Skip site setup for now"}
              </button>

              {(stepError || state.error || state.message) && (
                <p
                  aria-live="polite"
                  className={`rounded-md border p-3 text-sm leading-6 ${
                    state.message && !stepError && !state.error
                      ? "border-accent/25 bg-accent/[0.08] text-accent"
                      : "border-danger/30 bg-danger/[0.08] text-danger"
                  }`}
                  role={state.message && !stepError && !state.error ? "status" : "alert"}
                >
                  {stepError || state.error || state.message}
                </p>
              )}

              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-full max-w-[460px] px-4 sm:static sm:bottom-auto sm:left-auto sm:translate-x-0 sm:px-0 pt-1 flex gap-3">
                <Button disabled={pending} onClick={handleBack} variant="outline" className="min-h-11">
                  <ChevronLeft aria-hidden="true" size={16} />
                  Back
                </Button>
                <Button
                  className="flex-1 min-h-11"
                  disabled={!configured || pending}
                  onClick={handleFinalSubmit}
                >
                  {pending ? "Creating account…" : "Create account"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-5 border-t border-outline-variant/45 pt-4">
        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link
            className="font-medium text-accent underline-offset-4 hover:underline"
            href="/auth/login"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
