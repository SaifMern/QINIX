import { useState, useRef, useEffect } from "react";
import { Upload, FileText, X, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";
import { useOrgTerritories } from "@/hooks/useOrgTerritories";

const CHANNELS = [
  { value: "search_ads", label: "Search Ads" },
  { value: "social", label: "Social Media" },
  { value: "display", label: "Display" },
  { value: "landing_page", label: "Landing Page" },
  { value: "email", label: "Email" },
  { value: "affiliate", label: "Affiliate" },
];

const PRODUCT_TYPES = [
  { value: "sportsbook", label: "Sportsbook" },
  { value: "casino", label: "Casino" },
  { value: "exchange", label: "Exchange" },
  { value: "poker", label: "Poker" },
  { value: "general", label: "General" },
];

export interface EditablePolicy {
  id: string;
  title: string;
  content_text: string;
  territory_code: string;
  channel: string | null;
  product_type: string | null;
  effective_date: string | null;
  attachment_path: string | null;
  version: number;
}

interface AddPolicyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  policy?: EditablePolicy | null;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const AddPolicyDialog = ({ open, onOpenChange, onSuccess, policy }: AddPolicyDialogProps) => {
  const { territories: orgTerritories } = useOrgTerritories();
  const isEdit = !!policy;
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [territory, setTerritory] = useState("");
  const [channel, setChannel] = useState("");
  const [productType, setProductType] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [replaceAttachment, setReplaceAttachment] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      if (policy) {
        setTitle(policy.title);
        setDescription(policy.content_text || "");
        setTerritory(policy.territory_code || "");
        setChannel(policy.channel || "");
        setProductType(policy.product_type || "");
        setEffectiveDate(policy.effective_date || "");
        setPdfFile(null);
        setReplaceAttachment(false);
      } else {
        setTitle("");
        setDescription("");
        setTerritory("");
        setChannel("");
        setProductType("");
        setEffectiveDate("");
        setPdfFile(null);
        setReplaceAttachment(false);
      }
    }
  }, [open, policy]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF file only.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "File too large",
        description: "Maximum file size is 10MB for legal documents.",
        variant: "destructive",
      });
      return;
    }

    setPdfFile(file);
    setReplaceAttachment(true);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast({ title: "Title required", variant: "destructive" });
      return;
    }
    if (!territory) {
      toast({ title: "Territory required", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const orgId = await getCurrentOrganizationId();
      if (!orgId) throw new Error("No organization found");

      const { data: territoryData } = await supabase
        .from("territories")
        .select("id")
        .eq("code", territory)
        .single();

      let attachmentPath: string | null = policy?.attachment_path ?? null;

      if (pdfFile) {
        const fileName = `${orgId}/${Date.now()}-${pdfFile.name}`;
        const { error: uploadError } = await supabase.storage
          .from("policy-documents")
          .upload(fileName, pdfFile);

        if (uploadError) throw uploadError;
        attachmentPath = fileName;
      }

      if (isEdit && policy) {
        const { error } = await supabase
          .from("knowledge_base_docs")
          .update({
            title: title.trim(),
            content_text: description.trim(),
            territory_id: territoryData?.id || null,
            channel: channel || null,
            product_type: productType || null,
            effective_date: effectiveDate || null,
            attachment_path: attachmentPath,
            version: (policy.version || 1) + 1,
          })
          .eq("id", policy.id);

        if (error) throw error;

        toast({
          title: "Policy Updated",
          description: "The policy document has been updated successfully.",
        });
      } else {
        const { error } = await supabase
          .from("knowledge_base_docs")
          .insert({
            title: title.trim(),
            content_text: description.trim(),
            organization_id: orgId,
            territory_id: territoryData?.id || null,
            channel: channel || null,
            product_type: productType || null,
            effective_date: effectiveDate || null,
            attachment_path: attachmentPath,
            created_by: user.id,
          });

        if (error) throw error;

        toast({
          title: "Policy Added",
          description: "The policy document has been added successfully.",
        });
      }

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving policy:", error);
      toast({
        title: "Error",
        description: `Failed to ${isEdit ? "update" : "add"} policy. Please try again.`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasExistingPdf = !!policy?.attachment_path && !replaceAttachment;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Policy Document" : "Add Policy Document"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., UK Advertising Guidelines 2024"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description / Summary</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of the policy content..."
              className="min-h-[80px]"
            />
          </div>

          <div className="space-y-2">
            <Label>Territory *</Label>
            <Select value={territory} onValueChange={setTerritory}>
              <SelectTrigger>
                <SelectValue placeholder="Select territory" />
              </SelectTrigger>
              <SelectContent>
                {orgTerritories.map((t) => (
                  <SelectItem key={t.code} value={t.code}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Channel</Label>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger>
                  <SelectValue placeholder="Select channel" />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Product Type</Label>
              <Select value={productType} onValueChange={setProductType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {PRODUCT_TYPES.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="effectiveDate">Effective Date</Label>
            <Input
              id="effectiveDate"
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>PDF Document (max 10MB)</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            {pdfFile ? (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <FileText className="w-5 h-5 text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{pdfFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(pdfFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setPdfFile(null);
                    setReplaceAttachment(false);
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : hasExistingPdf ? (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <FileText className="w-5 h-5 text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">Existing PDF attached</p>
                  <p className="text-xs text-muted-foreground">Click below to replace</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                className="w-full h-20 border-dashed"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="flex flex-col items-center gap-1">
                  <Upload className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    Click to upload PDF
                  </span>
                </div>
              </Button>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {isEdit ? "Saving..." : "Adding..."}
              </>
            ) : (
              isEdit ? "Save Changes" : "Add Policy"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddPolicyDialog;
