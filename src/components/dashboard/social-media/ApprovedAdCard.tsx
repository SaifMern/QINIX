import { motion } from "framer-motion";
import { CheckCircle2, Rocket, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ApprovedAd } from "@/hooks/useApprovedAds";
import { cn } from "@/lib/utils";

interface ApprovedAdCardProps {
  ad: ApprovedAd;
  hasConnectedPlatforms: boolean;
  onDeploy: (adId: string) => void;
  index: number;
}

const ApprovedAdCard = ({
  ad,
  hasConnectedPlatforms,
  onDeploy,
  index,
}: ApprovedAdCardProps) => {
  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-success border-success/30";
    if (score >= 75) return "text-warning border-warning/30";
    return "text-destructive border-destructive/30";
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 + index * 0.05 }}
    >
      <Card className="hover:border-accent/30 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-medium text-foreground truncate">{ad.headline}</h3>
                {ad.score > 0 && (
                  <Badge variant="outline" className={cn("gap-1", getScoreColor(ad.score))}>
                    <CheckCircle2 className="w-3 h-3" />
                    {ad.score}%
                  </Badge>
                )}
              </div>
              
              {ad.body && (
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                  {ad.body}
                </p>
              )}
              
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {ad.approvedAt}
                </span>
                <span>•</span>
                <span>{ad.territory}</span>
                <span>•</span>
                <span>{ad.channel}</span>
              </div>
            </div>
            
            <Button
              variant="accent"
              size="sm"
              className="gap-1 flex-shrink-0"
              disabled={!hasConnectedPlatforms}
              onClick={() => onDeploy(ad.id)}
            >
              <Rocket className="w-3 h-3" />
              Deploy
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default ApprovedAdCard;
