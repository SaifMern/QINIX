import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { FileText, AlertTriangle, User, Calendar, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import AppSidebar from "@/components/dashboard/AppSidebar";
import ReviewItemDrawer from "@/components/dashboard/ReviewItemDrawer";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";

type ReviewStatus = "new" | "in_review" | "changes_requested" | "approved" | "archived";
type ReviewType = "ad_copy" | "reg_update";
type RiskLevel = "low" | "medium" | "high";
type TypeFilter = "all" | "ad_copy" | "reg_update";

interface ReviewItem {
  id: string;
  type: ReviewType;
  title: string;
  territory: string;
  organizationId?: string;
  territoryId?: string;
  status: ReviewStatus;
  riskLevel: RiskLevel;
  assignee?: string;
  createdAt: string;
  payload?: {
    headline?: string;
    body?: string;
    score?: number;
    channel?: string;
    summary?: {
      title?: string;
      key_changes?: string[];
      risk_level?: string;
      action_required?: string;
      effective_date?: string;
      impact_areas?: string[];
    };
    source_url?: string;
    source_name?: string;
    detected_at?: string;
    diff?: {
      addedCount?: number;
      removedCount?: number;
      changePercentage?: number;
      addedSections?: string[];
      removedSections?: string[];
    };
    english_translation?: Record<string, any>;
  };
}

const columns: { id: ReviewStatus; title: string }[] = [
  { id: "new", title: "New" },
  { id: "in_review", title: "In Review" },
  { id: "changes_requested", title: "Changes Requested" },
  { id: "approved", title: "Approved" },
  { id: "archived", title: "Archived" },
];

const riskColors: Record<RiskLevel, string> = {
  low: "bg-success/10 text-success border-success/20",
  medium: "bg-warning/10 text-warning border-warning/20",
  high: "bg-destructive/10 text-destructive border-destructive/20",
};

const typeIcons: Record<ReviewType, React.ElementType> = {
  ad_copy: FileText,
  reg_update: AlertTriangle,
};

const ReviewQueue = () => {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<ReviewItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [territoryFilter, setTerritoryFilter] = useState<string>("all");

  const fetchReviewItems = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("review_queue")
        .select(`
          id,
          type,
          status,
          risk_level,
          created_at,
          payload_json,
          organization_id,
          territory_id,
          territory:territories(name),
          assigned_to:profiles!review_queue_assigned_to_fkey(full_name)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const mappedItems: ReviewItem[] = (data || []).map((item: any) => {
        const payload = item.payload_json || {};
        return {
          id: item.id,
          type: item.type as ReviewType,
          title: payload.summary?.title || payload.headline || payload.title || payload.message?.slice(0, 60) || `${item.type.replace("_", " ")} review`,
          territory: item.territory?.name || "Unknown",
          organizationId: item.organization_id,
          territoryId: item.territory_id,
          status: item.status as ReviewStatus,
          riskLevel: (item.risk_level || "medium") as RiskLevel,
          assignee: item.assigned_to?.full_name,
          createdAt: format(new Date(item.created_at), "yyyy-MM-dd"),
          payload: {
            variant_key: payload.variant_key,
            headline: payload.headline,
            body: payload.body,
            score: payload.score,
            channel: payload.channel,
            // Format-specific fields from ad generator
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
            // Promo email fields
            subject: payload.subject,
            preheader: payload.preheader,
            bullets: payload.bullets,
            cta_text: payload.cta_text,
            cta_url_placeholder: payload.cta_url_placeholder,
            footer_compliance_line: payload.footer_compliance_line,
            secondary_cta_text: payload.secondary_cta_text,
            secondary_cta_url_placeholder: payload.secondary_cta_url_placeholder,
            // Push notification fields
            title: payload.title,
            // SMS fields
            message: payload.message,
            opt_out_text: payload.opt_out_text,
            summary: payload.summary || (payload.keyChanges ? {
              title: payload.sourceName,
              key_changes: payload.keyChanges,
            } : undefined),
            source_url: payload.sourceUrl,
            source_name: payload.sourceName,
            detected_at: payload.detectedAt,
            diff: payload.diff,
            english_translation: payload.english_translation,
          },
        };
      });

      setItems(mappedItems);
    } catch (error) {
      console.error("Error fetching review items:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviewItems();
  }, [fetchReviewItems]);

  const getItemsByStatus = (status: ReviewStatus) => {
    return items.filter((item) => {
      const matchesStatus = item.status === status;
      const matchesType = typeFilter === "all" || item.type === typeFilter;
      const matchesTerritory = territoryFilter === "all" || item.territory === territoryFilter;
      return matchesStatus && matchesType && matchesTerritory;
    });
  };

  const territories = [...new Set(items.map(i => i.territory))].sort();

  const getCountByType = (type: TypeFilter) => {
    if (type === "all") return items.filter(i => i.status === "new").length;
    return items.filter(i => i.status === "new" && i.type === type).length;
  };

  const handleItemClick = (item: ReviewItem) => {
    setSelectedItem(item);
    setDrawerOpen(true);
  };

  const handleStatusChange = async (itemId: string, newStatus: ReviewStatus) => {
    try {
      const { error } = await supabase
        .from("review_queue")
        .update({ status: newStatus })
        .eq("id", itemId);

      if (error) throw error;

      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, status: newStatus } : item
        )
      );

      if (selectedItem?.id === itemId) {
        setSelectedItem((prev) => prev ? { ...prev, status: newStatus } : null);
      }

      toast.success(`Item moved to ${newStatus.replace("_", " ")}`);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    }
  };

  return (
    <AppSidebar pendingReviewCount={items.filter(i => i.status === "new").length}>
      <div className="p-6 h-full">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                Review Queue
              </h1>
              <p className="text-muted-foreground mt-1">
                Review and approve ad copy and regulatory updates.
              </p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-4">
            <Tabs value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)} className="flex-1 overflow-hidden">
              <TabsList className="w-full sm:w-auto">
                <TabsTrigger value="all" className="gap-1.5 text-xs sm:text-sm">
                  All
                  <Badge variant="secondary" className="text-xs h-5 min-w-5 px-1.5">
                    {getCountByType("all")}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="ad_copy" className="gap-1.5 text-xs sm:text-sm">
                  <FileText className="w-3.5 h-3.5 hidden sm:block" />
                  Ads
                  <Badge variant="secondary" className="text-xs h-5 min-w-5 px-1.5">
                    {getCountByType("ad_copy")}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="reg_update" className="gap-1.5 text-xs sm:text-sm">
                  <AlertTriangle className="w-3.5 h-3.5 hidden sm:block" />
                  Regulatory
                  <Badge variant="secondary" className="text-xs h-5 min-w-5 px-1.5">
                    {getCountByType("reg_update")}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Select value={territoryFilter} onValueChange={setTerritoryFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Globe className="w-4 h-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Territory" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Territories</SelectItem>
                {territories.map(t => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {/* Kanban Board */}
        <div className="flex gap-4 overflow-x-auto pb-4 h-[calc(100%-140px)] scrollbar-thin">
          {columns.map((column, columnIndex) => {
            const columnItems = getItemsByStatus(column.id);
            return (
              <motion.div
                key={column.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: columnIndex * 0.1 }}
                className="flex-shrink-0 w-72"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-foreground text-sm">{column.title}</h3>
                    <Badge variant="secondary" className="text-xs h-5 min-w-5 px-1.5">
                      {columnItems.length}
                    </Badge>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-3">
                  {columnItems.map((item, itemIndex) => {
                    const TypeIcon = typeIcons[item.type];
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: columnIndex * 0.1 + itemIndex * 0.05 }}
                      >
                        <Card 
                          className="border border-border hover:border-primary/30 transition-all cursor-pointer group"
                          onClick={() => handleItemClick(item)}
                        >
                          <CardContent className="p-4">
                            {/* Type & Risk */}
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <TypeIcon className="w-3.5 h-3.5 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground capitalize">
                                  {item.type.replace("_", " ")}
                                </span>
                              </div>
                              <Badge 
                                variant="outline" 
                                className={cn("text-xs capitalize", riskColors[item.riskLevel])}
                              >
                                {item.riskLevel}
                              </Badge>
                            </div>

                            {/* Title */}
                            <h4 className="font-medium text-foreground text-sm mb-2 line-clamp-2">
                              {item.title}
                            </h4>

                            {/* Territory */}
                            <Badge variant="secondary" className="text-xs mb-3">
                              {item.territory}
                            </Badge>

                            {/* Footer */}
                            <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                              {item.assignee ? (
                                <div className="flex items-center gap-1">
                                  <User className="w-3 h-3" />
                                  <span>{item.assignee}</span>
                                </div>
                              ) : (
                                <span>Unassigned</span>
                              )}
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span>{item.createdAt}</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}

                  {columnItems.length === 0 && (
                    <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                      <p className="text-xs text-muted-foreground">No items</p>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Detail Drawer */}
        <ReviewItemDrawer
          item={selectedItem}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          onStatusChange={handleStatusChange}
          onItemChanged={fetchReviewItems}
        />
      </div>
    </AppSidebar>
  );
};

export default ReviewQueue;
