import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  AlertTriangle, 
  FileText, 
  Calendar, 
  User, 
  ExternalLink,
  CheckCircle2,
  XCircle,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
  MessageSquare,
  Send,
  Loader2,
  Plus,
  MinusCircle,
  PlusCircle,
  BarChart3,
  Languages,
  Pencil,
  RotateCcw,
  BookPlus,
  Rocket,
  X,
  History
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { VariantVersionHistoryDialog } from "@/components/dashboard/ad-generator/VariantVersionHistoryDialog";
import { saveVariantVersion } from "@/hooks/useVariantVersions";

type ReviewStatus = "new" | "in_review" | "changes_requested" | "approved" | "archived";
type ReviewType = "ad_copy" | "reg_update";
type RiskLevel = "low" | "medium" | "high";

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
    // Format-specific ad fields
    format?: string;
    headlines?: string[];
    descriptions?: string[];
    primary_text?: string;
    primary_texts?: string[];
    post_text?: string;
    description?: string;
    analysis?: string;
    checks?: { id: string; name: string; passed: boolean; reason: string }[];
    territory?: string;
    territoryCode?: string;
    productDetails?: string;
    // Promo email fields
    subject?: string;
    preheader?: string;
    bullets?: string[];
    cta_text?: string;
    cta_url_placeholder?: string;
    footer_compliance_line?: string;
    secondary_cta_text?: string;
    secondary_cta_url_placeholder?: string;
    // Push notification fields
    title?: string;
    // SMS fields
    message?: string;
    opt_out_text?: string;
    // DSP display fields
    advertiser_name?: string;
    english_translation?: Record<string, any>;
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
    // Diff data from regulatory monitor
    diff?: {
      addedCount?: number;
      removedCount?: number;
      changePercentage?: number;
      addedSections?: string[];
      removedSections?: string[];
    };
  };
}

interface Comment {
  id: string;
  comment: string;
  createdAt: string;
  userName: string;
  userInitials: string;
}

interface ReviewItemDrawerProps {
  item: ReviewItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange?: (itemId: string, newStatus: ReviewStatus) => void;
  isSubmitterView?: boolean;
  onResubmit?: (itemId: string, updatedPayload: Record<string, any>) => Promise<void>;
  /** Called when the drawer mutates the underlying review item (e.g. restore) so the parent can refetch. */
  onItemChanged?: () => void | Promise<void>;
}

const riskColors: Record<RiskLevel, string> = {
  low: "bg-success/10 text-success border-success/20",
  medium: "bg-warning/10 text-warning border-warning/20",
  high: "bg-destructive/10 text-destructive border-destructive/20",
};

const riskIcons: Record<RiskLevel, React.ElementType> = {
  low: TrendingDown,
  medium: Minus,
  high: TrendingUp,
};

const typeLabels: Record<ReviewType, string> = {
  ad_copy: "Ad Copy Review",
  reg_update: "Regulatory Update",
};

const ReviewItemDrawer = ({ item, open, onOpenChange, onStatusChange, isSubmitterView, onResubmit, onItemChanged }: ReviewItemDrawerProps) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedPayload, setEditedPayload] = useState<Record<string, any>>({});
  const [isResubmitting, setIsResubmitting] = useState(false);
  const navigate = useNavigate();
  const [showChangesPrompt, setShowChangesPrompt] = useState(false);
  const [changesReason, setChangesReason] = useState("");
  const [isSubmittingChanges, setIsSubmittingChanges] = useState(false);
  const [isAddingToKb, setIsAddingToKb] = useState(false);
  const [showKbConfirm, setShowKbConfirm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const handleAddToKnowledgeBase = async () => {
    if (!item || !onStatusChange) return;
    if (!item.organizationId) {
      toast.error("Missing organization context");
      return;
    }
    const summary = item.payload?.summary;
    const titleText = summary?.title || item.title;
    const parts: string[] = [];
    if (titleText) parts.push(`# ${titleText}`);
    if (summary?.action_required) parts.push(`## Action Required\n${summary.action_required}`);
    if (summary?.key_changes?.length) {
      parts.push(`## Key Changes\n${summary.key_changes.map(c => `- ${c}`).join("\n")}`);
    }
    if (summary?.impact_areas?.length) {
      parts.push(`## Impact Areas\n${summary.impact_areas.map(a => `- ${a}`).join("\n")}`);
    }
    if (item.payload?.source_name || item.payload?.source_url) {
      parts.push(`## Source\n${item.payload.source_name || ""}${item.payload.source_url ? ` — ${item.payload.source_url}` : ""}`.trim());
    }
    const contentText = parts.join("\n\n") || titleText;

    setIsAddingToKb(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const { error: kbError } = await supabase.from("knowledge_base_docs").insert({
        organization_id: item.organizationId,
        territory_id: item.territoryId ?? null,
        title: titleText.slice(0, 200),
        content_text: contentText,
        effective_date: summary?.effective_date || null,
        created_by: userData.user?.id ?? null,
      });
      if (kbError) throw kbError;

      onStatusChange(item.id, "approved");
      toast.success("Added to Knowledge Base and approved");
      setShowKbConfirm(false);
    } catch (e: any) {
      console.error("Add to KB failed:", e);
      toast.error(e?.message || "Failed to add to Knowledge Base");
    } finally {
      setIsAddingToKb(false);
    }
  };

  // Reset edit mode when item changes or drawer closes
  useEffect(() => {
    if (!open) {
      setIsEditing(false);
      setEditedPayload({});
      setShowChangesPrompt(false);
      setChangesReason("");
    }
  }, [open, item?.id]);

  const canEdit = isSubmitterView && item?.status === "changes_requested" && item?.type === "ad_copy";

  const handleRequestChanges = async () => {
    if (!item || !onStatusChange || !changesReason.trim()) return;
    setIsSubmittingChanges(true);
    try {
      // Post the reason as a comment first
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        await supabase.from("review_comments").insert({
          review_item_id: item.id,
          user_id: userData.user.id,
          comment: changesReason.trim(),
        });
      }
      // Then change status
      onStatusChange(item.id, "changes_requested");
      setShowChangesPrompt(false);
      setChangesReason("");
      await fetchComments(item.id);
    } catch (e) {
      console.error("Failed to request changes:", e);
      toast.error("Failed to request changes");
    } finally {
      setIsSubmittingChanges(false);
    }
  };

  const startEditing = () => {
    if (!item?.payload) return;
    setEditedPayload({ ...item.payload });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditedPayload({});
  };

  const handleResubmit = async () => {
    if (!item || !onResubmit) return;
    setIsResubmitting(true);
    try {
      await onResubmit(item.id, editedPayload);
      // Persist a version snapshot of the edited payload.
      const variantKey = (item.payload as any)?.variant_key;
      if (variantKey && item.organizationId) {
        await saveVariantVersion({
          organizationId: item.organizationId,
          variantKey,
          reviewItemId: item.id,
          source: "manual_edit",
          adFormat: (item.payload as any)?.channel ?? (item.payload as any)?.format ?? null,
          payload: { ...editedPayload, variant_key: variantKey },
          score: typeof editedPayload.score === "number" ? editedPayload.score : (item.payload as any)?.score ?? null,
          analysis: (item.payload as any)?.analysis ?? null,
          checks: (item.payload as any)?.checks ?? [],
          note: "Edited and resubmitted for review",
        });
      }
      setIsEditing(false);
      setEditedPayload({});
    } catch (e) {
      console.error("Resubmit failed:", e);
    } finally {
      setIsResubmitting(false);
    }
  };

  const updateField = (field: string, value: any) => {
    setEditedPayload(prev => ({ ...prev, [field]: value }));
  };

  const updateHeadline = (index: number, value: string) => {
    const updated = [...(editedPayload.headlines || [])];
    updated[index] = value;
    updateField("headlines", updated);
  };

  const updateDescription = (index: number, value: string) => {
    const updated = [...(editedPayload.descriptions || [])];
    updated[index] = value;
    updateField("descriptions", updated);
  };

  const updateBullet = (index: number, value: string) => {
    const updated = [...(editedPayload.bullets || [])];
    updated[index] = value;
    updateField("bullets", updated);
  };

  const updateArrayItem = (field: string, index: number, value: string) => {
    const updated = [...(editedPayload[field] || [])];
    updated[index] = value;
    updateField(field, updated);
  };

  const addArrayItem = (field: string, max: number) => {
    const current = editedPayload[field] || [];
    if (current.length >= max) return;
    updateField(field, [...current, ""]);
  };

  const removeArrayItem = (field: string, index: number) => {
    const current = editedPayload[field] || [];
    updateField(field, current.filter((_: unknown, i: number) => i !== index));
  };

  // Fetch comments when item changes
  useEffect(() => {
    if (item?.id && open) {
      fetchComments(item.id);
    } else {
      setComments([]);
    }
  }, [item?.id, open]);

  const fetchComments = async (reviewItemId: string) => {
    setLoadingComments(true);
    try {
      const { data, error } = await supabase
        .from("review_comments")
        .select(`
          id,
          comment,
          created_at,
          user:profiles!review_comments_user_id_fkey(full_name, email)
        `)
        .eq("review_item_id", reviewItemId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      const mappedComments: Comment[] = (data || []).map((c: any) => {
        const name = c.user?.full_name || c.user?.email || "Unknown";
        const initials = name
          .split(" ")
          .map((n: string) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2);
        return {
          id: c.id,
          comment: c.comment,
          createdAt: format(new Date(c.created_at), "MMM d, yyyy 'at' h:mm a"),
          userName: name,
          userInitials: initials,
        };
      });

      setComments(mappedComments);
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim() || !item) return;

    setSubmittingComment(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        toast.error("You must be logged in to comment");
        return;
      }

      const { error } = await supabase.from("review_comments").insert({
        review_item_id: item.id,
        user_id: userData.user.id,
        comment: newComment.trim(),
      });

      if (error) throw error;

      setNewComment("");
      await fetchComments(item.id);
      toast.success("Comment added");
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error("Failed to add comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  if (!item) return null;

  const isRegUpdate = item.type === "reg_update";
  const summary = item.payload?.summary;
  const RiskIcon = riskIcons[item.riskLevel];
  const showComments = item.status === "changes_requested" || item.status === "in_review" || comments.length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-hidden flex flex-col">
        <SheetHeader className="space-y-4 pb-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              {isRegUpdate ? (
                <AlertTriangle className="w-5 h-5 text-warning" />
              ) : (
                <FileText className="w-5 h-5 text-primary" />
              )}
              <Badge variant="outline" className="text-xs">
                {typeLabels[item.type]}
              </Badge>
            </div>
            <Badge 
              variant="outline" 
              className={cn("text-xs capitalize flex items-center gap-1", riskColors[item.riskLevel])}
            >
              <RiskIcon className="w-3 h-3" />
              {item.riskLevel} risk
            </Badge>
          </div>
          <SheetTitle className="text-left text-lg font-semibold leading-tight">
            {summary?.title || item.title}
          </SheetTitle>
          
          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <Badge variant="secondary">{item.territory}</Badge>
            <div className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>{item.createdAt}</span>
            </div>
            {item.assignee && (
              <div className="flex items-center gap-1">
                <User className="w-3 h-3" />
                <span>{item.assignee}</span>
              </div>
            )}
          </div>
          {item.type === "ad_copy" && (item.payload as any)?.variant_key && (
            <div className="flex justify-start">
              <Button
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 text-xs"
                onClick={() => setShowHistory(true)}
              >
                <History className="w-3.5 h-3.5" />
                Version history
              </Button>
            </div>
          )}
        </SheetHeader>

        <Separator />

        <ScrollArea className="flex-1 pr-4 -mr-4">
          <div className="space-y-6 py-4">
            {/* Regulatory Update Content */}
            {isRegUpdate && summary && (
              <>
                {summary.action_required && (
                  <div className="rounded-lg border border-warning/30 bg-warning/5 p-4">
                    <h4 className="font-medium text-sm text-warning flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-4 h-4" />
                      Action Required
                    </h4>
                    <p className="text-sm text-foreground">{summary.action_required}</p>
                  </div>
                )}

                {summary.key_changes && summary.key_changes.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-3">Key Changes</h4>
                    <ul className="space-y-2">
                      {summary.key_changes.map((change, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <ArrowRight className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                          <span className="text-muted-foreground">{change}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Diff Statistics and Changed Sections */}
                {item.payload?.diff && (
                  <div className="space-y-4">
                    <h4 className="font-medium text-sm text-foreground flex items-center gap-2">
                      <BarChart3 className="w-4 h-4" />
                      Change Analysis
                    </h4>
                    
                    {/* Diff Stats */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-lg border bg-success/5 border-success/20 p-3 text-center">
                        <div className="flex items-center justify-center gap-1 text-success mb-1">
                          <PlusCircle className="w-4 h-4" />
                          <span className="text-lg font-semibold">{item.payload.diff.addedCount || 0}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">Words Added</p>
                      </div>
                      <div className="rounded-lg border bg-destructive/5 border-destructive/20 p-3 text-center">
                        <div className="flex items-center justify-center gap-1 text-destructive mb-1">
                          <MinusCircle className="w-4 h-4" />
                          <span className="text-lg font-semibold">{item.payload.diff.removedCount || 0}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">Words Removed</p>
                      </div>
                      <div className="rounded-lg border bg-muted p-3 text-center">
                        <div className="flex items-center justify-center gap-1 text-foreground mb-1">
                          <BarChart3 className="w-4 h-4" />
                          <span className="text-lg font-semibold">{item.payload.diff.changePercentage || 0}%</span>
                        </div>
                        <p className="text-xs text-muted-foreground">Changed</p>
                      </div>
                    </div>

                    {/* Added Sections */}
                    {item.payload.diff.addedSections && item.payload.diff.addedSections.length > 0 && (
                      <div>
                        <h5 className="text-sm font-medium text-success flex items-center gap-1.5 mb-2">
                          <Plus className="w-3.5 h-3.5" />
                          New Content
                        </h5>
                        <div className="space-y-2">
                          {item.payload.diff.addedSections.map((section, index) => {
                            const sourceUrl = item.payload?.source_url;
                            const textFragment = encodeURIComponent(section.trim().split(/\s+/).slice(0, 6).join(' '));
                            const href = sourceUrl ? `${sourceUrl}#:~:text=${textFragment}` : undefined;
                            
                            return href ? (
                              <a
                                key={index}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block text-sm bg-success/5 border border-success/20 rounded-lg p-3 text-muted-foreground hover:bg-success/10 hover:border-success/40 transition-colors cursor-pointer group"
                              >
                                <span className="text-success font-mono mr-1">+</span>
                                {section}
                                <ExternalLink className="w-3 h-3 inline-block ml-1.5 opacity-0 group-hover:opacity-70 text-success transition-opacity" />
                              </a>
                            ) : (
                              <div 
                                key={index} 
                                className="text-sm bg-success/5 border border-success/20 rounded-lg p-3 text-muted-foreground"
                              >
                                <span className="text-success font-mono mr-1">+</span>
                                {section}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Removed Sections */}
                    {item.payload.diff.removedSections && item.payload.diff.removedSections.length > 0 && (
                      <div>
                        <h5 className="text-sm font-medium text-destructive flex items-center gap-1.5 mb-2">
                          <Minus className="w-3.5 h-3.5" />
                          Removed Content
                        </h5>
                        <div className="space-y-2">
                          {item.payload.diff.removedSections.map((section, index) => (
                            <div 
                              key={index} 
                              className="text-sm bg-destructive/5 border border-destructive/20 rounded-lg p-3 text-muted-foreground"
                            >
                              <span className="text-destructive font-mono mr-1">−</span>
                              {section}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {summary.impact_areas && summary.impact_areas.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-3">Impact Areas</h4>
                    <div className="flex flex-wrap gap-2">
                      {summary.impact_areas.map((area, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {summary.effective_date && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-2">Effective Date</h4>
                    <p className="text-sm text-muted-foreground">{summary.effective_date}</p>
                  </div>
                )}

                {item.payload?.source_url && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-2">Source</h4>
                    <a 
                      href={item.payload.source_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline flex items-center gap-1"
                    >
                      {item.payload.source_name || "View Source"}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </>
            )}

            {/* Ad Copy Content */}
            {!isRegUpdate && item.payload && (
              <>
                {/* Edit mode banner */}
                {canEdit && !isEditing && (
                  <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 flex items-center justify-between">
                    <p className="text-sm text-warning font-medium">Changes have been requested. You can amend and resubmit.</p>
                    <Button variant="outline" size="sm" onClick={startEditing} className="gap-1.5 shrink-0">
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </Button>
                  </div>
                )}
                {isEditing && (
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                    <p className="text-sm text-primary font-medium">Editing mode — amend the content below, then resubmit for review.</p>
                  </div>
                )}

                {/* Format-specific rendering for structured ad payloads */}
                {(item.payload.format === "google_ads_search_rsa") && item.payload.headlines && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-sm text-foreground mb-2">
                        Headlines ({(isEditing ? editedPayload.headlines : item.payload.headlines)?.length || 0})
                      </h4>
                      <div className="space-y-1.5">
                        {(isEditing ? editedPayload.headlines : item.payload.headlines)?.map((h: string, i: number) => (
                          <div key={i} className="flex items-center justify-between bg-muted/50 rounded px-3 py-1.5">
                            {isEditing ? (
                              <Input
                                value={h}
                                onChange={(e) => updateHeadline(i, e.target.value)}
                                className="h-7 text-sm font-medium border-primary/30 mr-2"
                                maxLength={30}
                              />
                            ) : (
                              <span className="text-sm font-medium truncate mr-2">{h}</span>
                            )}
                            <span className={`text-xs flex-shrink-0 ${h.length > 30 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                              {h.length}/30
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    {item.payload.descriptions && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-2">
                          Descriptions ({(isEditing ? editedPayload.descriptions : item.payload.descriptions)?.length || 0})
                        </h4>
                        <div className="space-y-1.5">
                          {(isEditing ? editedPayload.descriptions : item.payload.descriptions)?.map((d: string, i: number) => (
                            <div key={i} className="flex items-start justify-between bg-muted/50 rounded px-3 py-2">
                              {isEditing ? (
                                <Textarea
                                  value={d}
                                  onChange={(e) => updateDescription(i, e.target.value)}
                                  className="text-sm border-primary/30 mr-2 min-h-[60px]"
                                  maxLength={90}
                                />
                              ) : (
                                <span className="text-sm leading-relaxed mr-2">{d}</span>
                              )}
                              <span className={`text-xs flex-shrink-0 ${d.length > 90 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                                {d.length}/90
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {item.payload.format === "meta_feed" && (() => {
                  const source = isEditing ? editedPayload : item.payload;
                  const primaryTexts: string[] = Array.isArray(source.primary_texts)
                    ? source.primary_texts
                    : (source.primary_text ? [source.primary_text] : (isEditing ? [""] : []));
                  const headlines: string[] = Array.isArray(source.headlines)
                    ? source.headlines
                    : (source.headline ? [source.headline] : (isEditing ? [""] : []));
                  const ptOptimized = primaryTexts.length >= 5;
                  const hlOptimized = headlines.length >= 5;
                  return (
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-sm text-foreground">
                            Primary text ({primaryTexts.length} of 5)
                          </h4>
                          <Badge
                            variant="outline"
                            className={ptOptimized
                              ? "text-xs bg-success/10 text-success border-success/20"
                              : "text-xs bg-warning/10 text-warning border-warning/20"}
                          >
                            {ptOptimized ? "Fully optimized" : "Partially optimized"}
                          </Badge>
                        </div>
                        <div className="space-y-2">
                          {primaryTexts.map((text, i) => (
                            <div key={i} className="flex items-start gap-2">
                              {isEditing ? (
                                <>
                                  <Textarea
                                    value={text}
                                    onChange={(e) => updateArrayItem("primary_texts", i, e.target.value)}
                                    className="text-sm border-primary/30 min-h-[60px] flex-1"
                                    maxLength={500}
                                  />
                                  {primaryTexts.length > 1 && (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removeArrayItem("primary_texts", i)}>
                                      <X className="h-4 w-4" />
                                    </Button>
                                  )}
                                </>
                              ) : (
                                <p className="text-sm leading-relaxed bg-muted/50 rounded px-3 py-2 flex-1">{text}</p>
                              )}
                            </div>
                          ))}
                          {isEditing && primaryTexts.length < 5 && (
                            <Button variant="outline" size="sm" className="w-full" onClick={() => addArrayItem("primary_texts", 5)}>
                              + Add text option
                            </Button>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-sm text-foreground">
                            Headline ({headlines.length} of 5)
                          </h4>
                          <Badge
                            variant="outline"
                            className={hlOptimized
                              ? "text-xs bg-success/10 text-success border-success/20"
                              : "text-xs bg-warning/10 text-warning border-warning/20"}
                          >
                            {hlOptimized ? "Fully optimized" : "Partially optimized"}
                          </Badge>
                        </div>
                        <div className="space-y-2">
                          {headlines.map((headline, i) => (
                            <div key={i} className="flex items-center gap-2">
                              {isEditing ? (
                                <>
                                  <Input
                                    value={headline}
                                    onChange={(e) => updateArrayItem("headlines", i, e.target.value)}
                                    className="font-semibold border-primary/30 flex-1"
                                    maxLength={40}
                                  />
                                  {headlines.length > 1 && (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removeArrayItem("headlines", i)}>
                                      <X className="h-4 w-4" />
                                    </Button>
                                  )}
                                </>
                              ) : (
                                <p className="font-semibold bg-muted/50 rounded px-3 py-2 flex-1">{headline}</p>
                              )}
                            </div>
                          ))}
                          {isEditing && headlines.length < 5 && (
                            <Button variant="outline" size="sm" className="w-full" onClick={() => addArrayItem("headlines", 5)}>
                              + Add headline option
                            </Button>
                          )}
                        </div>
                      </div>
                      {(item.payload.description || isEditing) && (
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium text-sm text-foreground">Description</h4>
                            <span className={`text-xs ${(isEditing ? editedPayload.description : item.payload.description || "").length > 30 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                              {(isEditing ? editedPayload.description : item.payload.description || "").length}/30
                            </span>
                          </div>
                          {isEditing ? (
                            <Input value={editedPayload.description || ""} onChange={(e) => updateField("description", e.target.value)} className="text-sm border-primary/30" maxLength={30} />
                          ) : (
                            <p className="text-sm text-muted-foreground bg-muted/50 rounded px-3 py-2">{item.payload.description}</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {item.payload.format === "x_post" && (item.payload.post_text || isEditing) && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="font-medium text-sm text-foreground">Post Text</h4>
                      <span className={`text-xs ${(isEditing ? editedPayload.post_text : item.payload.post_text || "").length > 280 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                        {(isEditing ? editedPayload.post_text : item.payload.post_text || "").length}/280
                      </span>
                    </div>
                    {isEditing ? (
                      <Textarea value={editedPayload.post_text || ""} onChange={(e) => updateField("post_text", e.target.value)} className="text-sm border-primary/30 min-h-[80px]" maxLength={280} />
                    ) : (
                      <p className="text-sm leading-relaxed bg-muted/50 rounded px-3 py-3 whitespace-pre-wrap">{item.payload.post_text}</p>
                    )}
                  </div>
                )}

                {/* Promo Email format */}
                {item.payload.format === "promo_email" && (
                  <div className="space-y-4">
                    {(item.payload.subject || isEditing) && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-sm text-foreground">Subject Line</h4>
                          <span className={`text-xs ${(isEditing ? editedPayload.subject : item.payload.subject || "").length > 50 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                            {(isEditing ? editedPayload.subject : item.payload.subject || "").length}/50
                          </span>
                        </div>
                        {isEditing ? (
                          <Input value={editedPayload.subject || ""} onChange={(e) => updateField("subject", e.target.value)} className="text-sm font-semibold border-primary/30" maxLength={50} />
                        ) : (
                          <p className="text-sm font-semibold bg-muted/50 rounded px-3 py-2">{item.payload.subject}</p>
                        )}
                      </div>
                    )}
                    {(item.payload.preheader || isEditing) && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-sm text-foreground">Preheader</h4>
                          <span className={`text-xs ${(isEditing ? editedPayload.preheader : item.payload.preheader || "").length > 90 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                            {(isEditing ? editedPayload.preheader : item.payload.preheader || "").length}/90
                          </span>
                        </div>
                        {isEditing ? (
                          <Input value={editedPayload.preheader || ""} onChange={(e) => updateField("preheader", e.target.value)} className="text-sm italic border-primary/30" maxLength={90} />
                        ) : (
                          <p className="text-sm text-muted-foreground italic bg-muted/50 rounded px-3 py-2">{item.payload.preheader}</p>
                        )}
                      </div>
                    )}
                    {(item.payload.headline || isEditing) && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-sm text-foreground">Headline</h4>
                          <span className={`text-xs ${(isEditing ? editedPayload.headline : item.payload.headline || "").length > 45 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                            {(isEditing ? editedPayload.headline : item.payload.headline || "").length}/45
                          </span>
                        </div>
                        {isEditing ? (
                          <Input value={editedPayload.headline || ""} onChange={(e) => updateField("headline", e.target.value)} className="text-base font-bold border-primary/30" maxLength={45} />
                        ) : (
                          <p className="text-base font-bold bg-muted/50 rounded px-3 py-2">{item.payload.headline}</p>
                        )}
                      </div>
                    )}
                    {(item.payload.body || isEditing) && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-1">Body</h4>
                        {isEditing ? (
                          <Textarea value={editedPayload.body || ""} onChange={(e) => updateField("body", e.target.value)} className="text-sm border-primary/30 min-h-[100px]" />
                        ) : (
                          <p className="text-sm leading-relaxed bg-muted/50 rounded px-3 py-2 whitespace-pre-wrap">{item.payload.body}</p>
                        )}
                      </div>
                    )}
                    {item.payload.bullets && item.payload.bullets.length > 0 && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-2">Key Points</h4>
                        {isEditing ? (
                          <div className="space-y-1.5">
                            {(editedPayload.bullets || item.payload.bullets).map((bullet: string, i: number) => (
                              <div key={i} className="flex items-center gap-2">
                                <span className="text-primary">•</span>
                                <Input value={bullet} onChange={(e) => updateBullet(i, e.target.value)} className="text-sm border-primary/30" />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <ul className="space-y-1.5">
                            {item.payload.bullets.map((bullet: string, i: number) => (
                              <li key={i} className="flex items-start gap-2 text-sm">
                                <span className="text-primary mt-0.5">•</span>
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                    {(item.payload.cta_text || isEditing) && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-1">Call to Action</h4>
                        {isEditing ? (
                          <Input value={editedPayload.cta_text || ""} onChange={(e) => updateField("cta_text", e.target.value)} className="text-sm font-medium border-primary/30" />
                        ) : (
                          <div className="bg-primary/10 text-primary rounded px-3 py-2 text-sm font-medium text-center">{item.payload.cta_text}</div>
                        )}
                      </div>
                    )}
                    {(item.payload.footer_compliance_line || isEditing) && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-1">Compliance Footer</h4>
                        {isEditing ? (
                          <Input value={editedPayload.footer_compliance_line || ""} onChange={(e) => updateField("footer_compliance_line", e.target.value)} className="text-xs border-primary/30" />
                        ) : (
                          <p className="text-xs text-muted-foreground bg-muted/30 rounded px-3 py-2">{item.payload.footer_compliance_line}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Push Notification format */}
                {item.payload.format === "push_notification" && (
                  <div className="space-y-3">
                    {isEditing ? (
                      <div className="space-y-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium text-sm text-foreground">Title</h4>
                            <span className={`text-xs ${(editedPayload.title || "").length > 50 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                              {(editedPayload.title || "").length}/50
                            </span>
                          </div>
                          <Input value={editedPayload.title || ""} onChange={(e) => updateField("title", e.target.value)} className="text-sm font-semibold border-primary/30" maxLength={50} />
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium text-sm text-foreground">Body</h4>
                            <span className={`text-xs ${(editedPayload.body || "").length > 100 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                              {(editedPayload.body || "").length}/100
                            </span>
                          </div>
                          <Textarea value={editedPayload.body || ""} onChange={(e) => updateField("body", e.target.value)} className="text-sm border-primary/30 min-h-[60px]" maxLength={100} />
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-border bg-muted/30 p-4">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                            <span className="text-sm">🔔</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            {item.payload.title && (
                              <div className="flex items-center justify-between mb-0.5">
                                <p className="text-sm font-semibold truncate">{item.payload.title}</p>
                                <span className={`text-xs flex-shrink-0 ${item.payload.title.length > 50 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                                  {item.payload.title.length}/50
                                </span>
                              </div>
                            )}
                            {item.payload.body && (
                              <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">{item.payload.body}</p>
                                <span className={`text-xs flex-shrink-0 ${item.payload.body.length > 100 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                                  {item.payload.body.length}/100
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                    {item.payload.cta_url_placeholder && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-1">Deep Link</h4>
                        <p className="text-sm text-primary bg-muted/50 rounded px-3 py-1.5">{item.payload.cta_url_placeholder}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* SMS format */}
                {item.payload.format === "sms" && (
                  <div className="space-y-3">
                    {(item.payload.message || isEditing) && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-sm text-foreground">Message</h4>
                          <span className={`text-xs ${(isEditing ? editedPayload.message : item.payload.message || "").length > 160 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                            {(isEditing ? editedPayload.message : item.payload.message || "").length}/160
                          </span>
                        </div>
                        {isEditing ? (
                          <Textarea value={editedPayload.message || ""} onChange={(e) => updateField("message", e.target.value)} className="text-sm border-primary/30 min-h-[60px]" maxLength={160} />
                        ) : (
                          <div className="rounded-2xl rounded-bl-sm bg-muted/50 px-4 py-3 max-w-[85%]">
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{item.payload.message}</p>
                          </div>
                        )}
                      </div>
                    )}
                    {(item.payload.opt_out_text || isEditing) && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-1">Opt-out Text</h4>
                        {isEditing ? (
                          <Input value={editedPayload.opt_out_text || ""} onChange={(e) => updateField("opt_out_text", e.target.value)} className="text-xs border-primary/30" />
                        ) : (
                          <p className="text-xs text-muted-foreground bg-muted/30 rounded px-3 py-2">{item.payload.opt_out_text}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* DSP Display format */}
                {item.payload.format === "dsp_display" && (
                  <div className="space-y-3">
                    {(item.payload.advertiser_name || isEditing) && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-1">Advertiser Name</h4>
                        {isEditing ? (
                          <Input value={editedPayload.advertiser_name || ""} onChange={(e) => updateField("advertiser_name", e.target.value)} className="text-sm border-primary/30" maxLength={25} />
                        ) : (
                          <p className="text-sm text-muted-foreground bg-muted/30 rounded px-3 py-2">{item.payload.advertiser_name}</p>
                        )}
                      </div>
                    )}
                    {(item.payload.title || isEditing) && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-sm text-foreground">Title</h4>
                          <span className={`text-xs ${(isEditing ? editedPayload.title : item.payload.title || "").length > 30 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                            {(isEditing ? editedPayload.title : item.payload.title || "").length}/30
                          </span>
                        </div>
                        {isEditing ? (
                          <Input value={editedPayload.title || ""} onChange={(e) => updateField("title", e.target.value)} className="text-sm border-primary/30" maxLength={30} />
                        ) : (
                          <p className="text-base font-semibold bg-muted/50 p-3 rounded-lg">{item.payload.title}</p>
                        )}
                      </div>
                    )}
                    {(item.payload.description || isEditing) && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-sm text-foreground">Description</h4>
                          <span className={`text-xs ${(isEditing ? editedPayload.description : item.payload.description || "").length > 90 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                            {(isEditing ? editedPayload.description : item.payload.description || "").length}/90
                          </span>
                        </div>
                        {isEditing ? (
                          <Textarea value={editedPayload.description || ""} onChange={(e) => updateField("description", e.target.value)} className="text-sm border-primary/30 min-h-[60px]" maxLength={90} />
                        ) : (
                          <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">{item.payload.description}</p>
                        )}
                      </div>
                    )}
                    {(item.payload.cta_text || isEditing) && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-1">CTA</h4>
                        {isEditing ? (
                          <Input value={editedPayload.cta_text || ""} onChange={(e) => updateField("cta_text", e.target.value)} className="text-sm border-primary/30" maxLength={15} />
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-primary/10 text-primary text-xs font-medium px-2 py-1">{item.payload.cta_text}</span>
                        )}
                      </div>
                    )}
                    {item.payload.cta_url_placeholder && (
                      <div>
                        <h4 className="font-medium text-sm text-foreground mb-1">Landing URL</h4>
                        <p className="text-sm text-primary bg-muted/50 rounded px-3 py-1.5">{item.payload.cta_url_placeholder}</p>
                      </div>
                    )}
                  </div>
                )}


                {!item.payload.format && item.payload.headline && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-2">Headline</h4>
                    <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                      {item.payload.headline}
                    </p>
                  </div>
                )}
                {!item.payload.format && item.payload.body && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-2">Body Copy</h4>
                    <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                      {item.payload.body}
                    </p>
                  </div>
                )}

                {/* Compliance checks from AI scoring */}
                {item.payload.checks && item.payload.checks.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-3">Compliance Checks</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {item.payload.checks.filter(c => c.passed).map((check) => (
                        <Badge
                          key={check.id}
                          variant="outline"
                          className="text-xs bg-success/10 text-success border-success/20"
                          title={check.reason}
                        >
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          {check.name}
                        </Badge>
                      ))}
                      {item.payload.checks.filter(c => !c.passed).map((check) => (
                        <Badge
                          key={check.id}
                          variant="outline"
                          className="text-xs bg-destructive/10 text-destructive border-destructive/20"
                          title={check.reason}
                        >
                          <XCircle className="w-3 h-3 mr-1" />
                          {check.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* English Translation for compliance reviewers */}
                {item.payload.english_translation && Object.keys(item.payload.english_translation).length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-3 flex items-center gap-2">
                      <Languages className="w-4 h-4" />
                      English Translation
                    </h4>
                    <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3 space-y-2">
                      {Object.entries(item.payload.english_translation).map(([key, value]) => {
                        if (!value) return null;
                        const label = key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
                        if (Array.isArray(value)) {
                          return (
                            <div key={key}>
                              <span className="text-xs font-medium text-muted-foreground">{label}</span>
                              <ul className="mt-1 space-y-1">
                                {value.map((v: string, i: number) => (
                                  <li key={i} className="text-sm bg-muted/50 rounded px-3 py-1.5">{v}</li>
                                ))}
                              </ul>
                            </div>
                          );
                        }
                        return (
                          <div key={key}>
                            <span className="text-xs font-medium text-muted-foreground">{label}</span>
                            <p className="text-sm bg-muted/50 rounded px-3 py-1.5 mt-1">{String(value)}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}


                {item.payload.analysis && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-2">AI Analysis</h4>
                    <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                      {item.payload.analysis}
                    </p>
                  </div>
                )}

                {item.payload.score !== undefined && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-2">Compliance Score</h4>
                    <div className="flex items-center gap-3">
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className={cn(
                            "h-2 rounded-full transition-all",
                            item.payload.score >= 90 ? "bg-success" :
                            item.payload.score >= 70 ? "bg-warning" : "bg-destructive"
                          )}
                          style={{ width: `${item.payload.score}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-foreground min-w-[3rem]">
                        {item.payload.score}%
                      </span>
                    </div>
                  </div>
                )}

                {item.payload.channel && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-2">Channel</h4>
                    <Badge variant="secondary" className="capitalize">
                      {item.payload.channel}
                    </Badge>
                  </div>
                )}

                {item.payload.productDetails && (
                  <div>
                    <h4 className="font-medium text-sm text-foreground mb-2">Product Details</h4>
                    <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                      {item.payload.productDetails}
                    </p>
                  </div>
                )}
              </>
            )}

            {/* Fallback for items without structured content */}
            {!isRegUpdate && !item.payload?.headline && !item.payload?.body && !item.payload?.format && (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No additional details available</p>
              </div>
            )}

            {isRegUpdate && !summary && (
              <div className="text-center py-8 text-muted-foreground">
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Summary not yet available</p>
              </div>
            )}

            {/* Comments Section */}
            {showComments && (
              <>
                <Separator />
                <div>
                  <h4 className="font-medium text-sm text-foreground mb-4 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Review Comments
                    {comments.length > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        {comments.length}
                      </Badge>
                    )}
                  </h4>

                  {/* Comments List */}
                  {loadingComments ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    </div>
                  ) : comments.length > 0 ? (
                    <div className="space-y-4 mb-4">
                      {comments.map((comment) => (
                        <div key={comment.id} className="flex gap-3">
                          <Avatar className="w-8 h-8 flex-shrink-0">
                            <AvatarFallback className="text-xs bg-primary/10 text-primary">
                              {comment.userInitials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2 mb-1">
                              <span className="font-medium text-sm text-foreground">
                                {comment.userName}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {comment.createdAt}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                              {comment.comment}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground mb-4">
                      No comments yet. Add feedback to help improve future AI-generated content.
                    </p>
                  )}

                  {/* Add Comment Form */}
                  <div className="space-y-2">
                    <Textarea
                      placeholder="Add a comment... (used for ML model training)"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      className="resize-none min-h-[80px]"
                    />
                    <div className="flex justify-between items-center">
                      <p className="text-xs text-muted-foreground">
                        Comments help train the compliance AI
                      </p>
                      <Button
                        size="sm"
                        onClick={handleSubmitComment}
                        disabled={!newComment.trim() || submittingComment}
                      >
                        {submittingComment ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-2" />
                            Send
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </ScrollArea>

        <Separator />

        {/* Actions - only shown when onStatusChange handler is provided (i.e., from Review Queue) */}
        {onStatusChange && (
          <div className="space-y-3 pt-4">
            {/* Changes prompt inline */}
            {showChangesPrompt && (
              <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 space-y-2">
                <p className="text-sm font-medium text-warning">What needs to change?</p>
                <Textarea
                  placeholder="Explain what the submitter should fix…"
                  value={changesReason}
                  onChange={(e) => setChangesReason(e.target.value)}
                  className="resize-none min-h-[70px]"
                  autoFocus
                />
                <div className="flex gap-2 justify-end">
                  <Button variant="ghost" size="sm" onClick={() => { setShowChangesPrompt(false); setChangesReason(""); }} disabled={isSubmittingChanges}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleRequestChanges} disabled={!changesReason.trim() || isSubmittingChanges} className="gap-1.5">
                    {isSubmittingChanges ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Send & Request Changes
                  </Button>
                </div>
              </div>
            )}

            {!showChangesPrompt && (
              <div className="space-y-2">
                {isRegUpdate && (item.status === "new" || item.status === "in_review" || item.status === "changes_requested") && (
                  <Button
                    variant="outline"
                    className="w-full border-primary/40 text-primary hover:bg-primary/5"
                    onClick={() => setShowKbConfirm(true)}
                    disabled={isAddingToKb}
                  >
                    {isAddingToKb ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <BookPlus className="w-4 h-4 mr-2" />
                    )}
                    Add to Knowledge Base & Approve
                  </Button>
                )}
                <div className="flex items-center gap-3">
                  {(item.status === "new" || item.status === "in_review") && (
                    <>
                      <Button
                        className="flex-1"
                        onClick={() => onStatusChange(item.id, "approved")}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowChangesPrompt(true)}
                      >
                        Request Changes
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => onStatusChange(item.id, "archived")}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </>
                  )}
                  {item.status === "changes_requested" && (
                    <>
                      <Button
                        className="flex-1"
                        onClick={() => onStatusChange(item.id, "approved")}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Approve
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => onStatusChange(item.id, "archived")}
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Reject
                      </Button>
                    </>
                  )}
                  {item.status === "approved" && (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => onStatusChange(item.id, "archived")}
                    >
                      Archive
                    </Button>
                  )}

                  {item.status === "archived" && (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => onStatusChange(item.id, "new")}
                    >
                      Restore to Queue
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Submitter edit/resubmit actions */}
        {isSubmitterView && canEdit && isEditing && (
          <div className="flex items-center gap-3 pt-4">
            <Button
              className="flex-1 gap-2"
              onClick={handleResubmit}
              disabled={isResubmitting}
            >
              {isResubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
              Resubmit for Review
            </Button>
            <Button variant="outline" onClick={cancelEditing} disabled={isResubmitting}>
              Cancel
            </Button>
          </div>
        )}

        {/* Submitter launch action for approved ads */}
        {isSubmitterView && item?.status === "approved" && item?.type === "ad_copy" && (
          <div className="flex items-center gap-3 pt-4">
            <Button
              className="flex-1 gap-2"
              onClick={() => {
                onOpenChange(false);
                navigate(`/dashboard/social-media?deploy=${item.id}`);
              }}
            >
              <Rocket className="w-4 h-4" />
              Launch Ad
            </Button>
          </div>
        )}
      </SheetContent>

      <AlertDialog open={showKbConfirm} onOpenChange={(o) => !isAddingToKb && setShowKbConfirm(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add to Knowledge Base & approve?</AlertDialogTitle>
            <AlertDialogDescription>
              This will create a new policy document in your Knowledge Base from this regulatory update
              and mark the review item as approved. The doc will be visible to all org members and used
              by the Ask Regulatory assistant. You can edit or archive it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isAddingToKb}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); handleAddToKnowledgeBase(); }}
              disabled={isAddingToKb}
            >
              {isAddingToKb ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Adding…</>
              ) : (
                <><BookPlus className="w-4 h-4 mr-2" />Add & Approve</>
              )}
            </AlertDialogAction>

          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <VariantVersionHistoryDialog
        open={showHistory}
        onOpenChange={setShowHistory}
        variantKey={(item?.payload as any)?.variant_key ?? null}
        organizationId={item?.organizationId ?? null}
        reviewItemId={item?.id ?? null}
        adFormat={(item?.payload as any)?.channel ?? (item?.payload as any)?.format ?? null}
        onRestore={async (payload) => {
          if (!item) return;
          const variantKey = (item.payload as any)?.variant_key;
          const merged = { ...item.payload, ...payload, variant_key: variantKey };
          const { error } = await supabase
            .from("review_queue")
            .update({ payload_json: merged as any })
            .eq("id", item.id);
          if (error) {
            toast.error("Failed to restore version");
            throw error;
          }
          toast.success("Version restored on this review item");
          await onItemChanged?.();
          onOpenChange(false);
        }}
      />
    </Sheet>
  );
};

export default ReviewItemDrawer;
