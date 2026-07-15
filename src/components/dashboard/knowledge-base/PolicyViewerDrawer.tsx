import { useState, useEffect } from "react";
import { FileText, Globe, Layers, Tag, Calendar, Download, ExternalLink, AlertCircle, Pencil, Trash2, Loader2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface PolicyDoc {
  id: string;
  title: string;
  content_text: string;
  territory_name: string;
  territory_code: string;
  channel: string | null;
  product_type: string | null;
  version: number;
  effective_date: string | null;
  attachment_path: string | null;
  updated_at: string;
}

interface PolicyViewerDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policy: PolicyDoc | null;
  canEdit?: boolean;
  onEdit?: (policy: PolicyDoc) => void;
  onDeleted?: () => void;
}

const channelLabels: Record<string, string> = {
  search_ads: "Search Ads",
  social: "Social Media",
  display: "Display",
  landing_page: "Landing Page",
  email: "Email",
  affiliate: "Affiliate",
};

const productTypeLabels: Record<string, string> = {
  sportsbook: "Sportsbook",
  casino: "Casino",
  exchange: "Exchange",
  poker: "Poker",
  general: "General",
};

const PolicyViewerDrawer = ({ open, onOpenChange, policy, canEdit, onEdit, onDeleted }: PolicyViewerDrawerProps) => {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!policy) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("knowledge_base_docs")
        .update({ is_active: false })
        .eq("id", policy.id);
      if (error) throw error;
      toast({ title: "Policy removed", description: "The policy has been removed." });
      setShowDeleteConfirm(false);
      onOpenChange(false);
      onDeleted?.();
    } catch (error) {
      console.error("Error deleting policy:", error);
      toast({
        title: "Error",
        description: "Failed to remove policy. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    if (open && policy?.attachment_path) {
      loadPdfUrl();
    }
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
        setPdfUrl(null);
      }
    };
  }, [open, policy?.attachment_path]);

  const loadPdfUrl = async () => {
    if (!policy?.attachment_path) return;
    setIsLoadingPdf(true);
    try {
      const { data, error } = await supabase.storage
        .from("policy-documents")
        .createSignedUrl(policy.attachment_path, 3600); // 1 hour expiry

      if (error) throw error;
      setPdfUrl(data.signedUrl);
    } catch (error) {
      console.error("Error loading PDF:", error);
      toast({
        title: "Error",
        description: "Failed to load the PDF document.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingPdf(false);
    }
  };

  const handleDownload = async () => {
    if (!policy?.attachment_path) return;
    try {
      const { data, error } = await supabase.storage
        .from("policy-documents")
        .download(policy.attachment_path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = policy.title.replace(/[^a-z0-9]/gi, "_") + ".pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading PDF:", error);
      toast({
        title: "Error",
        description: "Failed to download the PDF.",
        variant: "destructive",
      });
    }
  };

  if (!policy) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader className="mb-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-muted">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <SheetTitle className="text-left text-lg">{policy.title}</SheetTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Version {policy.version} • Last updated {new Date(policy.updated_at).toLocaleDateString()}
              </p>
            </div>
          </div>
          {canEdit && (
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit?.(policy)}
              >
                <Pencil className="w-3 h-3 mr-1" />
                Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDeleteConfirm(true)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Remove
              </Button>
            </div>
          )}
        </SheetHeader>


        <ScrollArea className="h-[calc(100vh-180px)]">
          <div className="space-y-6 pr-4">
            {/* Metadata Badges */}
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">
                <Globe className="w-3 h-3 mr-1" />
                {policy.territory_name}
              </Badge>
              {policy.channel && (
                <Badge variant="secondary">
                  <Layers className="w-3 h-3 mr-1" />
                  {channelLabels[policy.channel] || policy.channel}
                </Badge>
              )}
              {policy.product_type && (
                <Badge variant="secondary">
                  <Tag className="w-3 h-3 mr-1" />
                  {productTypeLabels[policy.product_type] || policy.product_type}
                </Badge>
              )}
              {policy.effective_date && (
                <Badge variant="outline">
                  <Calendar className="w-3 h-3 mr-1" />
                  Effective: {policy.effective_date}
                </Badge>
              )}
            </div>

            <Separator />

            {/* Content Summary */}
            {policy.content_text && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-foreground">Summary</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {policy.content_text}
                </p>
              </div>
            )}

            <Separator />

            {/* PDF Viewer */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-foreground">Policy Document</h4>
                {policy.attachment_path && (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleDownload}>
                      <Download className="w-3 h-3 mr-1" />
                      Download
                    </Button>
                    {pdfUrl && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(pdfUrl, "_blank")}
                      >
                        <ExternalLink className="w-3 h-3 mr-1" />
                        Open
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {policy.attachment_path ? (
                <div className="rounded-lg border bg-muted/50 overflow-hidden">
                  {isLoadingPdf ? (
                    <div className="h-[400px] flex items-center justify-center">
                      <p className="text-sm text-muted-foreground">Loading PDF...</p>
                    </div>
                  ) : pdfUrl ? (
                    <iframe
                      src={pdfUrl}
                      className="w-full h-[500px]"
                      title={policy.title}
                    />
                  ) : (
                    <div className="h-[200px] flex items-center justify-center">
                      <p className="text-sm text-muted-foreground">
                        Unable to preview PDF
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed p-6 text-center">
                  <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    No PDF document attached to this policy.
                  </p>
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this policy?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove "{policy.title}" from your knowledge base. This action can be reversed by an administrator.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Removing...
                </>
              ) : (
                "Remove"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
};

export default PolicyViewerDrawer;
