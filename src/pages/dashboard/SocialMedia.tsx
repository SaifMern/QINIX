import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageSquare, Link2, Rocket, History, AlertCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AppSidebar from "@/components/dashboard/AppSidebar";
import PlatformCard from "@/components/dashboard/social-media/PlatformCard";
import ConnectPlatformDialog from "@/components/dashboard/social-media/ConnectPlatformDialog";
import ApprovedAdCard from "@/components/dashboard/social-media/ApprovedAdCard";
import DeployAdDialog from "@/components/dashboard/social-media/DeployAdDialog";
import DeploymentHistoryTable from "@/components/dashboard/social-media/DeploymentHistoryTable";
import { AD_CHANNELS } from "@/constants/adChannels";
import { MOCK_CONNECTIONS, MOCK_DEPLOYMENTS } from "@/constants/adPlatforms";
import { useApprovedAds } from "@/hooks/useApprovedAds";
import { useToast } from "@/hooks/use-toast";

const SocialMedia = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [connections, setConnections] = useState(MOCK_CONNECTIONS);
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  const [selectedPlatformId, setSelectedPlatformId] = useState<string | null>(null);
  const [deployDialogOpen, setDeployDialogOpen] = useState(false);
  const [selectedAdId, setSelectedAdId] = useState<string | null>(null);
  const [deployments, setDeployments] = useState(MOCK_DEPLOYMENTS);
  const [activeTab, setActiveTab] = useState("ad-destinations");
  const { toast } = useToast();

  const { ads: approvedAds, loading: adsLoading } = useApprovedAds();

  // Auto-open deploy dialog when arriving with ?deploy=<adId>
  useEffect(() => {
    const deployId = searchParams.get("deploy");
    if (!deployId || adsLoading) return;
    const ad = approvedAds.find((a) => a.id === deployId);
    if (ad) {
      setSelectedAdId(deployId);
      setActiveTab("deploy");
      setDeployDialogOpen(true);
    } else {
      toast({
        title: "Ad not found",
        description: "This approved ad is no longer available for deployment.",
        variant: "destructive",
      });
    }
    searchParams.delete("deploy");
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, adsLoading, approvedAds, setSearchParams, toast]);

  const connectedPlatformsCount = useMemo(
    () => Object.values(connections).filter((c) => c.connected).length,
    [connections]
  );
  const hasConnectedPlatforms = connectedPlatformsCount > 0;

  const handleConnect = (platformId: string) => {
    setSelectedPlatformId(platformId);
    setConnectDialogOpen(true);
  };

  const handleManage = (platformId: string) => {
    setSelectedPlatformId(platformId);
    setConnectDialogOpen(true);
  };

  const handleConnectionSuccess = (platformId: string) => {
    setConnections((prev) => ({
      ...prev,
      [platformId]: { connected: true, lastSync: "Just now" },
    }));
  };

  const handleDeploy = (adId: string) => {
    setSelectedAdId(adId);
    setDeployDialogOpen(true);
  };

  const handleDeploySuccess = () => {
    // In real implementation, refresh deployments from DB
  };

  return (
    <AppSidebar>
      <div className="p-6 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <MessageSquare className="w-6 h-6" />
            Ad Destinations Hub
          </h1>
          <p className="text-muted-foreground mt-1">
            Connect platforms and deploy approved ads with one click.
          </p>
        </motion.div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList>
            <TabsTrigger value="ad-destinations" className="gap-2">
              <Link2 className="w-4 h-4" />
              Ad Destinations ({connectedPlatformsCount}/{AD_CHANNELS.length})
            </TabsTrigger>
            <TabsTrigger value="deploy" className="gap-2">
              <Rocket className="w-4 h-4" />
              Ready to Deploy ({approvedAds.length})
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <History className="w-4 h-4" />
              Deployment History
            </TabsTrigger>
          </TabsList>

          {/* Ad Destinations Tab */}
          <TabsContent value="ad-destinations" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {AD_CHANNELS.map((platform, index) => (
                  <PlatformCard
                    key={platform.id}
                    platform={platform}
                    connected={connections[platform.id]?.connected || false}
                    lastSync={connections[platform.id]?.lastSync}
                    onConnect={handleConnect}
                    onManage={handleManage}
                    index={index}
                  />
                ))}
              </div>
            </motion.div>

            {!hasConnectedPlatforms && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Connect at least one platform to start deploying ads.
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>

          {/* Deploy Tab */}
          <TabsContent value="deploy" className="space-y-6">
            {!hasConnectedPlatforms && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Connect a platform first to enable deployment.
                </AlertDescription>
              </Alert>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Rocket className="w-5 h-5 text-accent" />
                  Approved Ads Ready for Deployment
                </CardTitle>
                <CardDescription>
                  These ads have passed compliance review and are ready to deploy.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {adsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : approvedAds.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Rocket className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No approved ads waiting for deployment.</p>
                    <p className="text-sm">Approved ads from the Review Queue will appear here.</p>
                  </div>
                ) : (
                  approvedAds.map((ad, index) => (
                    <ApprovedAdCard
                      key={ad.id}
                      ad={ad}
                      hasConnectedPlatforms={hasConnectedPlatforms}
                      onDeploy={handleDeploy}
                      index={index}
                    />
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <History className="w-5 h-5" />
                  Deployment History
                </CardTitle>
                <CardDescription>
                  Track all deployed ads and their status across platforms.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DeploymentHistoryTable deployments={deployments} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <ConnectPlatformDialog
          open={connectDialogOpen}
          onOpenChange={setConnectDialogOpen}
          platformId={selectedPlatformId}
          onSuccess={handleConnectionSuccess}
        />

        <DeployAdDialog
          open={deployDialogOpen}
          onOpenChange={setDeployDialogOpen}
          adId={selectedAdId}
          ads={approvedAds}
          connections={connections}
          onSuccess={handleDeploySuccess}
        />
      </div>
    </AppSidebar>
  );
};

export default SocialMedia;
