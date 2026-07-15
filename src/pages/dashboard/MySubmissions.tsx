import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { FileText, Calendar, User, MessageSquare, Clock, CheckCircle2, XCircle, AlertTriangle, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import AppSidebar from "@/components/dashboard/AppSidebar";
import ReviewItemDrawer from "@/components/dashboard/ReviewItemDrawer";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";

type ReviewStatus = "new" | "in_review" | "changes_requested" | "approved" | "archived";
type StatusFilter = "all" | ReviewStatus;

interface SubmissionItem {
  id: string;
  type: "ad_copy" | "reg_update";
  title: string;
  territory: string;
  organizationId?: string;
  territoryId?: string;
  status: ReviewStatus;
  riskLevel: "low" | "medium" | "high";
  assignee?: string;
  createdAt: string;
  commentCount: number;
  payload?: Record<string, any>;
}

const statusConfig: Record<ReviewStatus, { label: string; icon: React.ElementType; className: string }> = {
  new: { label: "Pending", icon: Clock, className: "bg-muted text-muted-foreground" },
  in_review: { label: "In Review", icon: Loader2, className: "bg-primary/10 text-primary" },
  changes_requested: { label: "Changes Requested", icon: XCircle, className: "bg-warning/10 text-warning" },
  approved: { label: "Approved", icon: CheckCircle2, className: "bg-success/10 text-success" },
  archived: { label: "Archived", icon: AlertTriangle, className: "bg-muted text-muted-foreground" },
};

const MySubmissions = () => {
  const [items, setItems] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const fetchSubmissions = useCallback(async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const { data, error } = await supabase
        .from("review_queue")
        .select(`
          id,
          type,
          status,
          risk_level,
          created_at,
          payload_json,
          territory:territories(name),
          assigned_to:profiles!review_queue_assigned_to_fkey(full_name),
          review_comments(id)
        `)
        .eq("created_by", userData.user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const mapped: SubmissionItem[] = (data || []).map((item: any) => {
        const payload = item.payload_json || {};
        return {
          id: item.id,
          type: item.type,
          title: payload.summary?.title || payload.headline || payload.headlines?.[0] || `${item.type.replace("_", " ")} review`,
          territory: item.territory?.name || "Unknown",
          organizationId: item.organization_id,
          territoryId: item.territory_id,
          status: item.status as ReviewStatus,
          riskLevel: (item.risk_level || "medium") as "low" | "medium" | "high",
          assignee: item.assigned_to?.full_name,
          createdAt: format(new Date(item.created_at), "yyyy-MM-dd"),
          commentCount: item.review_comments?.length || 0,
          payload: {
            variant_key: payload.variant_key,
            headline: payload.headline,
            body: payload.body,
            score: payload.score,
            channel: payload.channel,
            format: payload.format,
            headlines: payload.headlines,
            descriptions: payload.descriptions,
            primary_text: payload.primary_text,
            post_text: payload.post_text,
            description: payload.description,
            analysis: payload.analysis,
            checks: payload.checks,
            territory: payload.territory,
            territoryCode: payload.territoryCode,
            productDetails: payload.productDetails,
            subject: payload.subject,
            preheader: payload.preheader,
            bullets: payload.bullets,
            cta_text: payload.cta_text,
            cta_url_placeholder: payload.cta_url_placeholder,
            footer_compliance_line: payload.footer_compliance_line,
            secondary_cta_text: payload.secondary_cta_text,
            secondary_cta_url_placeholder: payload.secondary_cta_url_placeholder,
            title: payload.title,
            message: payload.message,
            opt_out_text: payload.opt_out_text,
          },
        };
      });

      setItems(mapped);
    } catch (error) {
      console.error("Error fetching submissions:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  const handleResubmit = async (itemId: string, updatedPayload: Record<string, any>) => {
    // Merge updated fields into existing payload_json and reset status to "new"
    const existingItem = items.find(i => i.id === itemId);
    if (!existingItem) return;

    const mergedPayload = { ...existingItem.payload, ...updatedPayload };

    const { error } = await supabase
      .from("review_queue")
      .update({
        payload_json: mergedPayload,
        status: "new",
      })
      .eq("id", itemId);

    if (error) {
      toast.error("Failed to resubmit. Please try again.");
      throw error;
    }

    toast.success("Resubmitted for review");
    setDrawerOpen(false);
    await fetchSubmissions();
  };

  const filteredItems = statusFilter === "all" ? items : items.filter(i => i.status === statusFilter);

  const getCount = (status: StatusFilter) => {
    if (status === "all") return items.length;
    return items.filter(i => i.status === status).length;
  };

  const handleItemClick = (item: SubmissionItem) => {
    setSelectedItem({
      ...item,
      type: item.type as "ad_copy" | "reg_update",
    });
    setDrawerOpen(true);
  };

  return (
    <AppSidebar>
      <div className="p-6 h-full">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="font-display text-2xl font-bold text-foreground">My Submissions</h1>
          <p className="text-muted-foreground mt-1">
            Track the status of your submitted ads and view compliance feedback.
          </p>

          <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)} className="mt-4">
            <div className="overflow-x-auto -mx-1 px-1 scrollbar-thin">
              <TabsList className="inline-flex w-auto min-w-0">
                <TabsTrigger value="all" className="gap-1.5 whitespace-nowrap">
                  All
                  <Badge variant="secondary" className="text-xs h-5 min-w-5 px-1.5">{getCount("all")}</Badge>
                </TabsTrigger>
                <TabsTrigger value="changes_requested" className="gap-1.5 whitespace-nowrap">
                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Changes Requested</span>
                  <span className="sm:hidden">Changes</span>
                  <Badge variant="secondary" className="text-xs h-5 min-w-5 px-1.5">{getCount("changes_requested")}</Badge>
                </TabsTrigger>
                <TabsTrigger value="in_review" className="gap-1.5 whitespace-nowrap">
                  <span className="hidden sm:inline">In Review</span>
                  <span className="sm:hidden">Review</span>
                  <Badge variant="secondary" className="text-xs h-5 min-w-5 px-1.5">{getCount("in_review")}</Badge>
                </TabsTrigger>
                <TabsTrigger value="approved" className="gap-1.5 whitespace-nowrap">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Approved</span>
                  <span className="sm:hidden">OK</span>
                  <Badge variant="secondary" className="text-xs h-5 min-w-5 px-1.5">{getCount("approved")}</Badge>
                </TabsTrigger>
              </TabsList>
            </div>
          </Tabs>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-medium text-foreground mb-1">No submissions yet</h3>
            <p className="text-sm text-muted-foreground">
              Ads you submit for compliance review will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 max-w-3xl">
            {filteredItems.map((item, index) => {
              const config = statusConfig[item.status];
              const StatusIcon = config.icon;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <Card
                    className="border border-border hover:border-primary/30 transition-all cursor-pointer"
                    onClick={() => handleItemClick(item)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-foreground text-sm truncate">{item.title}</h4>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <Badge variant="secondary" className="text-xs">{item.territory}</Badge>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {item.createdAt}
                            </span>
                            {item.assignee && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <User className="w-3 h-3" />
                                {item.assignee}
                              </span>
                            )}
                            {item.commentCount > 0 && (
                              <span className="text-xs text-primary flex items-center gap-1 font-medium">
                                <MessageSquare className="w-3 h-3" />
                                {item.commentCount} comment{item.commentCount !== 1 ? "s" : ""}
                              </span>
                            )}
                          </div>
                        </div>
                        <Badge className={cn("text-xs flex items-center gap-1 shrink-0", config.className)}>
                          <StatusIcon className={cn("w-3 h-3", item.status === "in_review" && "animate-spin")} />
                          {config.label}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}

        <ReviewItemDrawer
          item={selectedItem}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          isSubmitterView
          onResubmit={handleResubmit}
          onItemChanged={fetchSubmissions}
        />
      </div>
    </AppSidebar>
  );
};

export default MySubmissions;
