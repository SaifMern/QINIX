import { useState } from "react";
import { KeyRound, ExternalLink, Loader2 } from "lucide-react";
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
import { AD_CHANNELS, type AdChannel } from "@/constants/adChannels";
import { useToast } from "@/hooks/use-toast";

interface ConnectPlatformDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  platformId: string | null;
  onSuccess: (platformId: string) => void;
}

const ConnectPlatformDialog = ({
  open,
  onOpenChange,
  platformId,
  onSuccess,
}: ConnectPlatformDialogProps) => {
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [isConnecting, setIsConnecting] = useState(false);
  const { toast } = useToast();

  const platform = AD_CHANNELS.find((p) => p.id === platformId);

  const handleConnect = async () => {
    if (!platform) return;

    // Validate all fields are filled
    const missingFields = platform.requiredFields.filter(
      (field) => !credentials[field]?.trim()
    );

    if (missingFields.length > 0) {
      toast({
        title: "Missing credentials",
        description: `Please fill in: ${missingFields.join(", ")}`,
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);

    // Simulate API connection (replace with real implementation)
    await new Promise((resolve) => setTimeout(resolve, 1500));

    toast({
      title: "Platform connected",
      description: `${platform.name} has been successfully connected.`,
    });

    setIsConnecting(false);
    setCredentials({});
    onSuccess(platform.id);
    onOpenChange(false);
  };

  const handleFieldChange = (field: string, value: string) => {
    setCredentials((prev) => ({ ...prev, [field]: value }));
  };

  if (!platform) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-2xl">{platform.icon}</span>
            Connect {platform.name}
          </DialogTitle>
          <DialogDescription>
            Enter your API credentials to connect. These will be stored securely.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {platform.requiredFields.map((field) => (
            <div key={field} className="space-y-2">
              <Label htmlFor={field} className="flex items-center gap-2">
                <KeyRound className="w-3 h-3 text-muted-foreground" />
                {field}
              </Label>
              <Input
                id={field}
                type="password"
                placeholder={`Enter your ${field}`}
                value={credentials[field] || ""}
                onChange={(e) => handleFieldChange(field, e.target.value)}
              />
            </div>
          ))}

          <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
            <ExternalLink className="w-3 h-3" />
            <a
              href={platform.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-accent"
            >
              How to get {platform.name} API credentials
            </a>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConnect} disabled={isConnecting}>
            {isConnecting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Connecting...
              </>
            ) : (
              "Connect"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConnectPlatformDialog;
