import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Lock, Mail, User } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import SEO from "@/components/SEO";
import { validateEmail, validatePassword } from "@/features/auth/authValidation";
import { useAuthSession, getSafeNextPath } from "@/hooks/useAuthSession";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/errors";
import { authService } from "@/services/authService";

type AuthMode = "signin" | "signup" | "forgot" | "reset";
type AuthField = "email" | "password" | "fullName" | "consent";
type AuthErrors = Partial<Record<AuthField, string>>;

interface AuthFormData {
  email: string;
  password: string;
  fullName: string;
}

function getInitialMode(mode: string | null): AuthMode {
  if (mode === "reset") return "reset";
  if (mode === "forgot") return "forgot";
  return "signin";
}

export default function Auth() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mode, setMode] = useState<AuthMode>(() => getInitialMode(searchParams.get("mode")));
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<AuthFormData>({
    email: "",
    password: "",
    fullName: "",
  });
  const [consentGiven, setConsentGiven] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});

  const safeNext = getSafeNextPath(searchParams.get("next"));
  const handlePasswordRecovery = useCallback(() => setMode("reset"), []);

  useAuthSession({
    isResetMode: mode === "reset",
    nextPath: safeNext,
    navigate,
    onPasswordRecovery: handlePasswordRecovery,
  });

  const updateField = (field: keyof AuthFormData, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const validateForm = (): boolean => {
    const nextErrors: AuthErrors = {};
    const emailError = validateEmail(formData.email);

    if (emailError) {
      nextErrors.email = emailError;
    }

    if (mode === "signup") {
      const passwordError = validatePassword(formData.password);
      if (passwordError) {
        nextErrors.password = passwordError;
      }
      if (!formData.fullName.trim()) {
        nextErrors.fullName = "Please enter your name";
      }
      if (!consentGiven) {
        nextErrors.consent = "You must agree to the Privacy Policy to create an account";
      }
    } else if (!formData.password) {
      nextErrors.password = "Please enter your password";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      if (mode === "signup") {
        const emailRedirectTo = safeNext
          ? `${window.location.origin}${safeNext}`
          : `${window.location.origin}/`;

        const { error } = await authService.signUp({
          email: formData.email,
          password: formData.password,
          fullName: formData.fullName,
          emailRedirectTo,
          consentGivenAt: new Date().toISOString(),
        });

        if (error?.message.includes("already registered")) {
          toast({
            title: "Account exists",
            description: "This email is already registered. Please sign in instead.",
            variant: "destructive",
          });
          setMode("signin");
          return;
        }

        if (error) throw error;

        toast({
          title: "Check your email",
          description: "We've sent you a confirmation link to complete your registration.",
        });
        return;
      }

      const { error } = await authService.signIn({
        email: formData.email,
        password: formData.password,
      });

      if (error?.message.includes("Invalid login credentials")) {
        toast({
          title: "Invalid credentials",
          description: "The email or password you entered is incorrect.",
          variant: "destructive",
        });
        return;
      }

      if (error) throw error;
    } catch (error: unknown) {
      toast({
        title: "Error",
        description: getErrorMessage(error, "Something went wrong. Please try again."),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const renderForm = () => {
    if (mode === "forgot") {
      return <ForgotPasswordForm onBack={() => setMode("signin")} />;
    }

    if (mode === "reset") {
      return <ResetPasswordForm onComplete={() => setMode("signin")} />;
    }

    return (
      <>
        <div className="mb-8">
          <div className="mb-7 flex items-center justify-center">
            <img
              src="/brand/qinix-logo-horizontal.png"
              alt="QINIX"
              className="h-auto w-[190px] object-contain"
            />
          </div>
          <div className="mb-6 h-px w-12 rounded-full bg-[#FBBF24]" />
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em] text-white">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-white/60">
            {mode === "signin"
              ? "Sign in to continue to your QINIX workspace"
              : "Create your secure QINIX workspace account"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder="John Doe"
                  className="pl-10"
                  value={formData.fullName}
                  onChange={(event) => updateField("fullName", event.target.value)}
                  autoComplete="name"
                />
              </div>
              {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="you@company.com"
                className="pl-10"
                value={formData.email}
                onChange={(event) => updateField("email", event.target.value)}
                autoComplete="email"
              />
            </div>
            {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() => setMode("forgot")}
                  className="text-sm text-accent hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                className="pl-10"
                value={formData.password}
                onChange={(event) => updateField("password", event.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
              />
            </div>
            {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
          </div>

          {mode === "signup" && (
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <Checkbox
                  id="consent"
                  checked={consentGiven}
                  onCheckedChange={(checked) => setConsentGiven(checked === true)}
                  className="mt-0.5"
                />
                <label
                  htmlFor="consent"
                  className="cursor-pointer text-sm leading-snug text-muted-foreground"
                >
                  I agree to the{" "}
                  <Link to="/privacy" target="_blank" className="text-accent hover:underline">
                    Privacy Policy
                  </Link>{" "}
                  and consent to the processing of my personal data as described therein.
                </label>
              </div>
              {errors.consent && <p className="text-sm text-destructive">{errors.consent}</p>}
            </div>
          )}

          <Button type="submit" variant="default" className="w-full" size="lg" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {mode === "signin" ? "Signing in..." : "Creating account..."}
              </>
            ) : mode === "signin" ? (
              "Sign In"
            ) : (
              "Create Account"
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-muted-foreground">
          Don't have an account yet?{" "}
          <Link to="/contact" className="font-medium text-accent hover:underline">
            Book a demo
          </Link>
        </p>
      </>
    );
  };

  return (
    <div className="dark relative min-h-screen overflow-hidden bg-[#202020] text-white">
      <SEO
        title="Sign In | QINIX"
        description="Sign in to QINIX to manage your iGaming compliance review workflow."
        canonical="/auth"
        noindex
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 45% at 12% 8%, rgba(251,191,36,0.12), transparent 65%), radial-gradient(ellipse 55% 50% at 88% 92%, rgba(5,93,81,0.42), transparent 70%)",
        }}
      />
      <div aria-hidden="true" className="grid-lines-dark pointer-events-none absolute inset-0 opacity-[0.16]" />

      <main className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.2, 0.8, 0.2, 1] }}
          className="w-full max-w-[470px]"
        >
          <Link
            to="/"
            className="mb-5 inline-flex items-center gap-2 rounded-lg px-1 py-2 text-sm font-medium text-white/60 transition-colors hover:text-[#FBBF24] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#FBBF24]/45"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <section className="rounded-[24px] border border-white/10 bg-[#141414]/95 p-6 shadow-[0_36px_90px_-36px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-9">
            {renderForm()}
          </section>

          <p className="mt-5 text-center text-xs leading-relaxed text-white/35">
            Secure access to your QINIX compliance workspace.
          </p>
        </motion.div>
      </main>
    </div>
  );
}
