import { useState } from "react";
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
import { Loader2, Shield, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { MFAEnrollment } from "@/hooks/useMFA";

interface MFAEnrollmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enrollment: MFAEnrollment | null;
  onVerify: (code: string) => Promise<boolean>;
  onCancel: () => void;
  loading: boolean;
}

export const MFAEnrollmentDialog = ({
  open,
  onOpenChange,
  enrollment,
  onVerify,
  onCancel,
  loading,
}: MFAEnrollmentDialogProps) => {
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCopySecret = async () => {
    if (enrollment?.totp.secret) {
      await navigator.clipboard.writeText(enrollment.totp.secret);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Secret key copied to clipboard.",
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleVerify = async () => {
    if (!enrollment || code.length !== 6) return;

    const success = await onVerify(code);
    if (success) {
      setCode("");
      onOpenChange(false);
    }
  };

  const handleCancel = () => {
    setCode("");
    onCancel();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Set Up Two-Factor Authentication
          </DialogTitle>
          <DialogDescription>
            Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)
          </DialogDescription>
        </DialogHeader>

        {enrollment && (
          <div className="space-y-4">
            {/* QR Code */}
            <div className="flex justify-center p-4 bg-white rounded-lg">
              <img
                src={enrollment.totp.qr_code}
                alt="MFA QR Code"
                className="w-48 h-48"
              />
            </div>

            {/* Secret Key */}
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">
                Can't scan? Enter this key manually:
              </Label>
              <div className="flex gap-2">
                <code className="flex-1 px-3 py-2 text-sm font-mono bg-muted rounded break-all">
                  {enrollment.totp.secret}
                </code>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopySecret}
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-primary" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Verification Code Input */}
            <div className="space-y-2">
              <Label htmlFor="mfa-code">Enter the 6-digit code from your app</Label>
              <Input
                id="mfa-code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="text-center text-xl tracking-widest font-mono"
                autoComplete="one-time-code"
              />
            </div>
          </div>
        )}

        <DialogFooter className="flex gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleCancel} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleVerify}
            disabled={loading || code.length !== 6}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify & Enable"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
