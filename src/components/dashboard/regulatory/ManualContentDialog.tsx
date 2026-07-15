import { useState } from "react";
import { Loader2, Upload, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";
import { toast } from "sonner";

interface ManualContentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: {
    id: string;
    name: string;
    url: string;
  } | null;
  onSuccess: () => void;
}

export function ManualContentDialog({
  open,
  onOpenChange,
  source,
  onSuccess,
}: ManualContentDialogProps) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!source || !content.trim()) {
      toast.error("Please paste the regulatory content");
      return;
    }

    if (content.trim().length < 100) {
      toast.error("Content seems too short. Please paste the full regulatory text.");
      return;
    }

    setLoading(true);

    try {
      // Get user's organization
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const orgId = await getCurrentOrganizationId();
      if (!orgId) throw new Error("No organization found");

      // Generate a simple checksum
      const encoder = new TextEncoder();
      const data = encoder.encode(content.trim());
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const checksum = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");

      // Create a manual fetch run
      const { data: fetchRun, error: fetchError } = await supabase
        .from("reg_fetch_runs")
        .insert({
          source_id: source.id,
          status: "success",
          checksum,
          extracted_text: content.trim().substring(0, 50000),
          fetch_method: "manual",
        })
        .select("id")
        .single();

      if (fetchError) throw fetchError;

      // Update source last_checked_at
      await supabase
        .from("reg_sources")
        .update({ last_checked_at: new Date().toISOString() })
        .eq("id", source.id);

      toast.success(`Content uploaded for "${source.name}". Changes will be detected on next scan.`);
      setContent("");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error uploading manual content:", error);
      toast.error(error.message || "Failed to upload content");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Upload Content Manually
          </DialogTitle>
          <DialogDescription>
            This source requires authentication to access automatically.
            Copy the regulatory content from{" "}
            <a
              href={source?.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              {source?.name || "the source"}
            </a>{" "}
            and paste it below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-warning/30 bg-warning/5 p-3">
            <p className="text-sm text-warning flex items-center gap-2">
              <FileText className="w-4 h-4 flex-shrink-0" />
              Log into the source website, copy the full regulatory text, and paste it here.
              This will be used for change detection on future scans.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="manual-content">Regulatory Content</Label>
            <Textarea
              id="manual-content"
              placeholder="Paste the regulatory text content here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[200px] font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              {content.length > 0
                ? `${content.length.toLocaleString()} characters`
                : "Paste at least 100 characters of content"}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || content.trim().length < 100}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload Content
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
