import { useState } from "react";
import { Rocket, Loader2, CheckCircle2 } from "lucide-react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { AD_CHANNELS } from "@/constants/adChannels";
import type { ApprovedAd } from "@/hooks/useApprovedAds";
import { useToast } from "@/hooks/use-toast";

interface DeployAdDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adId: string | null;
  ads: ApprovedAd[];
  connections: Record<string, { connected: boolean; lastSync?: string }>;
  onSuccess: () => void;
}

const DeployAdDialog = ({
  open,
  onOpenChange,
  adId,
  ads,
  connections,
  onSuccess,
}: DeployAdDialogProps) => {
  const [selectedPlatform, setSelectedPlatform] = useState<string>("");
  const [campaignName, setCampaignName] = useState("");
  const [isDeploying, setIsDeploying] = useState(false);
  const { toast } = useToast();

  const ad = ads.find((a) => a.id === adId);
  const connectedPlatforms = AD_CHANNELS.filter((p) => connections[p.id]?.connected);

  const handleDeploy = async () => {
    if (!selectedPlatform) {
      toast({
        title: "Select a platform",
        description: "Please choose a platform to deploy to.",
        variant: "destructive",
      });
      return;
    }

    setIsDeploying(true);

    // Simulate deployment (replace with real API call)
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const platform = AD_CHANNELS.find((p) => p.id === selectedPlatform);
    const finalCampaignName = campaignName.trim() || `${ad?.territory}_Campaign_${Date.now()}`;

    toast({
      title: "Ad deployed successfully!",
      description: (
        <div className="flex flex-col gap-1">
          <span>
            Deployed to <strong>{platform?.name}</strong>
          </span>
          <span className="text-xs text-muted-foreground">
            Campaign: {finalCampaignName}
          </span>
        </div>
      ),
    });

    setIsDeploying(false);
    setSelectedPlatform("");
    setCampaignName("");
    onSuccess();
    onOpenChange(false);
  };

  if (!ad) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="w-5 h-5 text-accent" />
            Deploy Ad
          </DialogTitle>
          <DialogDescription>
            Select a connected platform to deploy this ad.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Ad Preview */}
          <div className="p-3 bg-muted/50 rounded-lg border">
            <p className="font-medium text-sm">{ad.headline}</p>
            {ad.body && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{ad.body}</p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-muted-foreground">{ad.territory}</span>
              <span className="text-xs text-muted-foreground">•</span>
              {ad.score > 0 && (
                <span className="flex items-center gap-1 text-xs text-success">
                  <CheckCircle2 className="w-3 h-3" />
                  {ad.score}% compliant
                </span>
              )}
            </div>
          </div>

          {/* Platform Selection */}
          <div className="space-y-2">
            <Label>Deploy to</Label>
            <RadioGroup value={selectedPlatform} onValueChange={setSelectedPlatform}>
              {connectedPlatforms.map((platform) => (
                <div
                  key={platform.id}
                  className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => setSelectedPlatform(platform.id)}
                >
                  <RadioGroupItem value={platform.id} id={platform.id} />
                  <span className="text-lg">{platform.icon}</span>
                  <div className="flex-1">
                    <Label htmlFor={platform.id} className="cursor-pointer font-medium">
                      {platform.name}
                    </Label>
                    <p className="text-xs text-muted-foreground">{platform.description}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>

            {connectedPlatforms.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No platforms connected. Connect a platform first.
              </p>
            )}
          </div>

          {/* Campaign Name */}
          <div className="space-y-2">
            <Label htmlFor="campaignName">Campaign Name (optional)</Label>
            <Input
              id="campaignName"
              placeholder="Auto-generated if empty"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Leave empty to auto-generate: {ad.territory}_Campaign_{"{timestamp}"}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="accent"
            onClick={handleDeploy}
            disabled={isDeploying || !selectedPlatform}
          >
            {isDeploying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Deploying...
              </>
            ) : (
              <>
                <Rocket className="w-4 h-4" />
                Deploy Now
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DeployAdDialog;
