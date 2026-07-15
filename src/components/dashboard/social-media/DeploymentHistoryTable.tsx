import { motion } from "framer-motion";
import { ExternalLink, Pause, Play, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdDeployment } from "@/constants/adPlatforms";
import { cn } from "@/lib/utils";

interface DeploymentHistoryTableProps {
  deployments: AdDeployment[];
}

const statusConfig: Record<AdDeployment["status"], { label: string; className: string }> = {
  live: { label: "Live", className: "bg-success/10 text-success border-success/30" },
  pending: { label: "Pending", className: "bg-warning/10 text-warning border-warning/30" },
  paused: { label: "Paused", className: "bg-muted text-muted-foreground" },
  failed: { label: "Failed", className: "bg-destructive/10 text-destructive border-destructive/30" },
};

const DeploymentHistoryTable = ({ deployments }: DeploymentHistoryTableProps) => {
  if (deployments.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No deployments yet.</p>
        <p className="text-sm">Deploy your first ad to see it here.</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.3 }}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Ad</TableHead>
            <TableHead>Platform</TableHead>
            <TableHead>Campaign</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Deployed</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {deployments.map((deployment) => {
            const status = statusConfig[deployment.status];
            return (
              <TableRow key={deployment.id}>
                <TableCell className="font-medium max-w-[200px] truncate">
                  {deployment.adHeadline}
                </TableCell>
                <TableCell>{deployment.platform}</TableCell>
                <TableCell className="text-muted-foreground">
                  {deployment.campaignName}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn(status.className)}>
                    {status.label}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {deployment.deployedAt}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    {deployment.platformLink && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <a href={deployment.platformLink} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </Button>
                    )}
                    {deployment.status === "live" && (
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Pause className="w-4 h-4" />
                      </Button>
                    )}
                    {deployment.status === "paused" && (
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Play className="w-4 h-4" />
                      </Button>
                    )}
                    {deployment.status === "failed" && (
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <RotateCcw className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </motion.div>
  );
};

export default DeploymentHistoryTable;
