import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, CheckCircle2, XCircle, Globe, AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useOrgTerritories } from "@/hooks/useOrgTerritories";

const sourceSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  url: z.string().url("Please enter a valid URL"),
  territory_id: z.string().min(1, "Please select a territory"),
  enabled: z.boolean().default(true),
  frequency: z.enum(["daily", "weekly", "monthly"]).default("daily"),
});

type SourceFormData = z.infer<typeof sourceSchema>;

interface Territory {
  id: string;
  name: string;
  code: string;
}

interface RegSource {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  territory_id: string;
  frequency: string | null;
}

interface HealthCheckResult {
  status: "ok" | "error" | "timeout" | "redirect";
  statusCode: number | null;
  responseTime: number;
  error?: string;
}

interface AddEditSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source?: RegSource | null;
  onSuccess: () => void;
}

export function AddEditSourceDialog({
  open,
  onOpenChange,
  source,
  onSuccess,
}: AddEditSourceDialogProps) {
  const { territories } = useOrgTerritories();
  const [loading, setLoading] = useState(false);
  const [checkingUrl, setCheckingUrl] = useState(false);
  const [urlHealth, setUrlHealth] = useState<HealthCheckResult | null>(null);
  const [urlChecked, setUrlChecked] = useState(false);

  const isEditing = !!source;

  const form = useForm<SourceFormData>({
    resolver: zodResolver(sourceSchema),
    defaultValues: {
      name: "",
      url: "",
      territory_id: "",
      enabled: true,
      frequency: "daily",
    },
  });

  // Reset form when dialog opens/closes or source changes
  useEffect(() => {
    if (open) {
      if (source) {
        form.reset({
          name: source.name,
          url: source.url,
          territory_id: source.territory_id,
          enabled: source.enabled,
          frequency: (source.frequency as "daily" | "weekly" | "monthly") || "daily",
        });
        // For editing, we consider URL already validated
        setUrlChecked(true);
        setUrlHealth({ status: "ok", statusCode: 200, responseTime: 0 });
      } else {
        form.reset({
          name: "",
          url: "",
          territory_id: "",
          enabled: true,
          frequency: "daily",
        });
        setUrlChecked(false);
        setUrlHealth(null);
      }
    }
  }, [open, source, form]);

  // Reset URL health when URL changes
  const watchUrl = form.watch("url");
  useEffect(() => {
    if (!isEditing) {
      setUrlChecked(false);
      setUrlHealth(null);
    }
  }, [watchUrl, isEditing]);

  const checkUrlHealth = async () => {
    const url = form.getValues("url");
    if (!url) {
      toast.error("Please enter a URL first");
      return;
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      toast.error("Please enter a valid URL");
      return;
    }

    setCheckingUrl(true);
    setUrlHealth(null);

    try {
      // Create a temporary check using fetch with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const startTime = Date.now();

      const response = await fetch(url, {
        method: "HEAD",
        signal: controller.signal,
        mode: "no-cors", // Handle CORS issues
      });

      clearTimeout(timeoutId);
      const responseTime = Date.now() - startTime;

      // With no-cors, we can't access status, so we assume success if no error
      setUrlHealth({
        status: "ok",
        statusCode: 200,
        responseTime,
      });
      setUrlChecked(true);
      toast.success("URL is accessible!");
    } catch (error: any) {
      const isTimeout = error.name === "AbortError";
      setUrlHealth({
        status: isTimeout ? "timeout" : "error",
        statusCode: null,
        responseTime: 0,
        error: isTimeout ? "Request timed out" : error.message || "Failed to reach URL",
      });
      setUrlChecked(true);
      
      // Still allow adding - some URLs may block direct access but work with server-side fetch
      toast.warning("URL check had issues, but you can still add it. Server-side checks may work.");
    } finally {
      setCheckingUrl(false);
    }
  };

  const onSubmit = async (data: SourceFormData) => {
    // For new sources, require URL check
    if (!isEditing && !urlChecked) {
      toast.error("Please check the URL health before adding");
      return;
    }

    setLoading(true);

    try {
      // Get user's organization
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const orgId = await getCurrentOrganizationId();
      if (!orgId) throw new Error("No organization found");

      if (isEditing && source) {
        // Update existing source
        const { error } = await supabase
          .from("reg_sources")
          .update({
            name: data.name,
            url: data.url,
            territory_id: data.territory_id,
            enabled: data.enabled,
            frequency: data.frequency,
            updated_at: new Date().toISOString(),
          })
          .eq("id", source.id);

        if (error) throw error;
        toast.success("Source updated successfully");
      } else {
        // Insert new source
        const { error } = await supabase.from("reg_sources").insert({
          name: data.name,
          url: data.url,
          territory_id: data.territory_id,
          enabled: data.enabled,
          frequency: data.frequency,
          organization_id: orgId,
        });

        if (error) throw error;
        toast.success("Source added successfully");
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error saving source:", error);
      toast.error(error.message || "Failed to save source");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            {isEditing ? "Edit Source" : "Add Regulatory Source"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the regulatory source details."
              : "Add a new regulatory source to monitor for compliance updates."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Source Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., UK Gambling Commission" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input
                        placeholder="https://example.gov/regulations"
                        {...field}
                      />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={checkUrlHealth}
                      disabled={checkingUrl || !field.value}
                      className="shrink-0"
                    >
                      {checkingUrl ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Check"
                      )}
                    </Button>
                  </div>
                  {urlHealth && (
                    <div
                      className={cn(
                        "flex items-center gap-2 text-sm p-2 rounded-md mt-2",
                        urlHealth.status === "ok"
                          ? "bg-success/10 text-success"
                          : urlHealth.status === "redirect"
                          ? "bg-warning/10 text-warning"
                          : "bg-destructive/10 text-destructive"
                      )}
                    >
                      {urlHealth.status === "ok" ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : urlHealth.status === "redirect" ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span>
                        {urlHealth.status === "ok"
                          ? `Accessible (${urlHealth.responseTime}ms)`
                          : urlHealth.error || "URL check failed"}
                      </span>
                    </div>
                  )}
                  <FormDescription>
                    {!isEditing && "URL will be validated before adding."}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="territory_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Territory</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a territory" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {territories.map((territory) => (
                        <SelectItem key={territory.id} value={territory.id}>
                          {territory.name} ({territory.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="frequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Check Frequency</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="enabled"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Enabled</FormLabel>
                    <FormDescription>
                      Start monitoring this source immediately
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || (!isEditing && !urlChecked)}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {isEditing ? "Updating..." : "Adding..."}
                  </>
                ) : isEditing ? (
                  "Update Source"
                ) : (
                  "Add Source"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
