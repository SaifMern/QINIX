import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, LogIn, ShieldAlert, XCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface PendingDetail {
  label: string;
  value: string;
}

interface SignInResumeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Called after a session is (re)established. Should re-run the pending
   * action. May throw or reject; the dialog surfaces the error inline.
   */
  onResume: () => void | Promise<void>;
  /** Short description of what will resume after sign-in. */
  resumeLabel?: string;
  /** Optional structured summary of the pending action (format, territory, etc.). */
  pendingDetails?: PendingDetail[];
  /** Called when the user chooses to discard the pending action. */
  onDiscard?: () => void;
}

type ResumeState =
  | { status: "idle" }
  | { status: "resuming" }
  | { status: "error"; message: string }
  | { status: "done" };

/**
 * Modal shown when an in-flight action fails with 401 / missing session. It
 * saves the pending request, prompts the user to re-authenticate, and then
 * transparently retries the exact same step — no toast-only dead ends.
 */
export const SignInResumeDialog = ({
  open,
  onOpenChange,
  onResume,
  resumeLabel = "your request",
  pendingDetails,
  onDiscard,
}: SignInResumeDialogProps) => {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resume, setResume] = useState<ResumeState>({ status: "idle" });
  // Guard against double-fires from overlapping auth events (SIGNED_IN then TOKEN_REFRESHED).
  const resumedRef = useRef(false);

  useEffect(() => {
    if (!open) {
      setPassword("");
      setSubmitting(false);
      setResume({ status: "idle" });
      resumedRef.current = false;
    }
  }, [open]);

  // Auto-retry as soon as a valid session appears (this tab or another).
  useEffect(() => {
    if (!open) return;
    const runResume = async () => {
      if (resumedRef.current) return;
      resumedRef.current = true;
      setResume({ status: "resuming" });
      try {
        await onResume();
        setResume({ status: "done" });
        toast({
          title: "Signed in — resuming",
          description: `We picked up ${resumeLabel} right where you left off.`,
        });
        // Close shortly after so the user sees the success state briefly.
        setTimeout(() => onOpenChange(false), 600);
      } catch (err: any) {
        const message = err?.message ?? "Something went wrong while resuming. You can retry below.";
        setResume({ status: "error", message });
        // Allow another attempt.
        resumedRef.current = false;
      }
    };

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") &&
        session?.access_token
      ) {
        void runResume();
      }
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [open, onResume, onOpenChange, resumeLabel, toast]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        toast({
          title: "Sign-in failed",
          description: error.message || "Please check your email and password.",
          variant: "destructive",
        });
        setSubmitting(false);
        return;
      }
      // onAuthStateChange listener above triggers the retry + close.
    } catch (err: any) {
      toast({
        title: "Sign-in failed",
        description: err?.message ?? "An unexpected error occurred.",
        variant: "destructive",
      });
      setSubmitting(false);
    }
  };

  const retryResume = async () => {
    resumedRef.current = true;
    setResume({ status: "resuming" });
    try {
      await onResume();
      setResume({ status: "done" });
      toast({
        title: "Resumed",
        description: `${resumeLabel} continued successfully.`,
      });
      setTimeout(() => onOpenChange(false), 600);
    } catch (err: any) {
      const message = err?.message ?? "Retry failed. Please try again.";
      setResume({ status: "error", message });
      resumedRef.current = false;
    }
  };

  const goToFullSignIn = () => {
    const next = `${window.location.pathname}${window.location.search}`;
    window.location.assign(`/auth?next=${encodeURIComponent(next)}`);
  };

  const handleDiscard = () => {
    onDiscard?.();
    onOpenChange(false);
  };

  const busy = submitting || resume.status === "resuming";
  const authed = resume.status === "resuming" || resume.status === "done" || resume.status === "error";

  return (
    <Dialog open={open} onOpenChange={(next) => (busy ? null : onOpenChange(next))}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="rounded-full bg-warning/10 p-2 text-warning">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <DialogTitle>Sign in to finish {resumeLabel}</DialogTitle>
          </div>
          <DialogDescription>
            Your session expired mid-request. We've saved everything — sign in and we'll retry the
            exact same step automatically. Nothing was lost.
          </DialogDescription>
        </DialogHeader>

        {pendingDetails && pendingDetails.length > 0 && (
          <div className="rounded-lg border bg-muted/40 p-3 space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Waiting to retry
            </p>
            <dl className="space-y-1">
              {pendingDetails.map((d) => (
                <div key={d.label} className="flex items-start justify-between gap-3 text-sm">
                  <dt className="text-muted-foreground shrink-0">{d.label}</dt>
                  <dd className="text-foreground font-medium text-right truncate">{d.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {resume.status === "resuming" && (
          <div className="flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/5 p-3 text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-accent" />
            <span>Signed in — retrying {resumeLabel}…</span>
          </div>
        )}

        {resume.status === "done" && (
          <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 p-3 text-sm">
            <CheckCircle2 className="w-4 h-4 text-success" />
            <span>Resumed successfully.</span>
          </div>
        )}

        {resume.status === "error" && (
          <div className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <div className="flex items-center gap-2 text-destructive">
              <XCircle className="w-4 h-4" />
              <span className="font-medium">Retry failed</span>
            </div>
            <p className="text-muted-foreground">{resume.message}</p>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={handleDiscard}>
                Discard
              </Button>
              <Button type="button" size="sm" onClick={retryResume}>
                Try again
              </Button>
            </div>
          </div>
        )}

        {!authed && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resume-email">Email</Label>
              <Input
                id="resume-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                disabled={busy}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="resume-password">Password</Label>
              <Input
                id="resume-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={busy}
              />
            </div>

            <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between gap-2">
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={goToFullSignIn} disabled={busy}>
                  Full sign-in page
                </Button>
                {onDiscard && (
                  <Button type="button" variant="ghost" onClick={handleDiscard} disabled={busy}>
                    Discard
                  </Button>
                )}
              </div>
              <Button type="submit" disabled={busy || !email || !password}>
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 mr-2" />
                    Sign in & retry
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
