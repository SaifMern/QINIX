import * as React from "react";
import { motion } from "framer-motion";
import { 
  TrendingUp, 
  FileText, 
  Clock, 
  CheckCircle2,
  Loader2,
  BarChart3,
  Info
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useOverviewStats } from "@/hooks/useOverviewStats";
import { useNavigate } from "react-router-dom";
import { UsageOverviewCard } from "@/components/dashboard/UsageOverviewCard";
import { useOrgTerritories } from "@/hooks/useOrgTerritories";
import { useHasActiveSubscription } from "@/hooks/useHasActiveSubscription";
import { NoSubscriptionWelcome } from "@/components/dashboard/NoSubscriptionWelcome";
import { OnboardingChecklist } from "@/components/dashboard/OnboardingChecklist";


// Territory risks are now fetched dynamically via useOrgTerritories

const statusColorMap: Record<string, string> = {
  Approved: "text-success border-success/30 bg-success/10",
  "In Review": "text-primary border-primary/30 bg-primary/10",
  "Changes Requested": "text-warning border-warning/30 bg-warning/10",
  Pending: "text-muted-foreground border-border bg-muted",
};

const statusDotMap: Record<string, string> = {
  Approved: "bg-success",
  "In Review": "bg-primary",
  "Changes Requested": "bg-warning",
  Pending: "bg-muted-foreground",
};

const Overview = () => {
  const { stats, recentActivity, loading } = useOverviewStats();
  const { territories: orgTerritories } = useOrgTerritories();
  const navigate = useNavigate();
  const { isActive: hasSub, isLoading: subLoading } = useHasActiveSubscription();

  // Calculate compliance score from real data
  const complianceScore = stats.totalSubmissions > 0
    ? Math.round((stats.approved / stats.totalSubmissions) * 100)
    : 0;

  const statsCards = [
    {
      title: "Overall Compliance Score",
      value: `${complianceScore}%`,
      subtitle: stats.totalSubmissions > 0 ? "Based on approved submissions" : "No submissions yet",
      icon: TrendingUp,
    },
    {
      title: "Active Ads",
      value: String(stats.approved),
      subtitle: "Click to view in audit log",
      icon: BarChart3,
      onClick: () => navigate("/dashboard/audit-log"),
    },
    {
      title: "Total Submissions",
      value: String(stats.totalSubmissions),
      subtitle: "All submitted ads",
      icon: FileText,
      onClick: () => navigate("/dashboard/my-submissions"),
    },
    {
      title: "In Review",
      value: String(stats.inReview),
      subtitle: "Awaiting compliance check",
      icon: Clock,
      onClick: () => navigate("/dashboard/my-submissions"),
    },
  ];

  return (
    <AppSidebar>
      {!subLoading && !hasSub ? (
        <NoSubscriptionWelcome />
      ) : (
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-2xl font-bold text-foreground">
            Compliance Overview
          </h1>
          <p className="text-muted-foreground mt-1">
            Monitor your iGaming marketing compliance status across all territories.
          </p>
        </motion.div>

        <OnboardingChecklist />

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {statsCards.map((stat, index) => (
                <motion.div
                  key={stat.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card
                    className={`border border-border ${stat.onClick ? "cursor-pointer hover:border-primary/30 transition-colors" : ""}`}
                    onClick={stat.onClick}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">
                            {stat.title}
                          </p>
                          <span className="text-3xl font-bold text-foreground">
                            {stat.value}
                          </span>
                          <p className="text-xs text-muted-foreground mt-1">
                            {stat.subtitle}
                          </p>
                        </div>
                        <div className="p-2 rounded-lg bg-muted">
                          <stat.icon className="w-5 h-5 text-muted-foreground" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Three Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Activity */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Card className="border border-border h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
                      {recentActivity.length > 0 && (
                        <button
                          onClick={() => navigate("/dashboard/my-submissions")}
                          className="text-xs text-primary hover:underline"
                        >
                          View all
                        </button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {recentActivity.length > 0 ? (
                      <div className="space-y-4">
                        {recentActivity.map((activity) => (
                          <div
                            key={activity.id}
                            className="flex items-start gap-3 cursor-pointer hover:bg-muted/50 -mx-2 px-2 py-1 rounded-md transition-colors"
                            onClick={() => navigate("/dashboard/my-submissions")}
                          >
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${statusDotMap[activity.status] || "bg-muted-foreground"}`} />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">
                                  {activity.action}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {activity.territory} • {activity.time}
                                </p>
                              </div>
                            </div>
                            <Badge variant="outline" className={`text-xs shrink-0 whitespace-nowrap ${statusColorMap[activity.status] || ""}`}>
                              {activity.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No recent activity. Start by generating some ad copy!
                      </p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Territory Risks */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <Card className="border border-border h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-semibold">Territory Risks</CardTitle>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-[260px] text-xs">
                            <p>Risk scores reflect regulatory complexity, enforcement activity, and recent policy changes in each territory. Higher scores indicate lower compliance risk.</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {orgTerritories.length > 0 ? orgTerritories.map((territory) => (
                        <div key={territory.code} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-foreground">
                              {territory.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {territory.risk_score ?? 50}%
                            </span>
                          </div>
                          <Progress value={territory.risk_score ?? 50} className="h-2" />
                        </div>
                      )) : (
                        <p className="text-sm text-muted-foreground">
                          No territories enabled. Add territories in Settings.
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Usage Overview */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
              >
                <UsageOverviewCard />
              </motion.div>
            </div>
          </>
        )}
      </div>
      )}
    </AppSidebar>
  );
};

export default Overview;
