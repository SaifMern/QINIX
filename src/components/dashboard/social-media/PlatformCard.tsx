import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Settings2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AdChannel } from "@/constants/adChannels";

interface PlatformCardProps {
  platform: AdChannel;
  connected: boolean;
  lastSync?: string;
  onConnect: (platformId: string) => void;
  onManage: (platformId: string) => void;
  index: number;
}

const PlatformCard = ({
  platform,
  connected,
  lastSync,
  onConnect,
  onManage,
  index,
}: PlatformCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.05 }}
    >
      <Card className="h-full hover:border-accent/30 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{platform.icon}</span>
              <div>
                <h3 className="font-medium text-foreground">{platform.name}</h3>
                <p className="text-xs text-muted-foreground">{platform.description}</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            {connected ? (
              <Badge variant="outline" className="gap-1 text-success border-success/30">
                <CheckCircle2 className="w-3 h-3" />
                Connected
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <XCircle className="w-3 h-3" />
                Not connected
              </Badge>
            )}
            
            {connected ? (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onManage(platform.id)}
                className="gap-1"
              >
                <Settings2 className="w-3 h-3" />
                Manage
              </Button>
            ) : (
              <Button 
                variant="default" 
                size="sm"
                onClick={() => onConnect(platform.id)}
              >
                Connect
              </Button>
            )}
          </div>
          
          {connected && lastSync && (
            <p className="text-xs text-muted-foreground mt-2">
              Last sync: {lastSync}
            </p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default PlatformCard;
