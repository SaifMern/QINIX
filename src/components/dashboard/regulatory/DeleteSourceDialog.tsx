import { useState } from "react";
import { Loader2, Trash2, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DeleteSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: { id: string; name: string } | null;
  onSuccess: () => void;
}

export function DeleteSourceDialog({
  open,
  onOpenChange,
  source,
  onSuccess,
}: DeleteSourceDialogProps) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!source) return;

    setLoading(true);

    try {
      // First delete related records (health checks, fetch runs and updates)
      const { error: healthError } = await supabase
        .from("reg_source_health_checks")
        .delete()
        .eq("source_id", source.id);

      if (healthError) throw healthError;

      const { error: runsError } = await supabase
        .from("reg_fetch_runs")
        .delete()
        .eq("source_id", source.id);

      if (runsError) throw runsError;

      const { error: updatesError } = await supabase
        .from("reg_updates")
        .delete()
        .eq("source_id", source.id);

      if (updatesError) throw updatesError;

      // Now delete the source
      const { error } = await supabase
        .from("reg_sources")
        .delete()
        .eq("id", source.id);

      if (error) throw error;

      toast.success(`"${source.name}" has been deleted`);
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error deleting source:", error);
      toast.error(error.message || "Failed to delete source");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-5 h-5" />
            Delete Regulatory Source
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete <strong>"{source?.name}"</strong>?
            <br />
            <br />
            This will permanently remove the source and all associated fetch history
            and regulatory updates. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Source
              </>
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
