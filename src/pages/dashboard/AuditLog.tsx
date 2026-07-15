import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Download, User, Clock, FileText, Loader2, ChevronDown, Hash, Building2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface AuditEntry {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  user_id: string | null;
  user_name: string;
  user_email: string | null;
  organization_id: string;
  created_at: string;
  metadata_json: Record<string, any> | null;
}

const actionLabels: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  "ad_copy.submitted": { label: "Ad Submitted", variant: "secondary" },
  "ad_copy.generated": { label: "Ad Generated", variant: "secondary" },
  "ad_copy.auto_rejected": { label: "Auto-Rejected", variant: "destructive" },
  "review.approved": { label: "Approved", variant: "default" },
  "review.rejected": { label: "Rejected", variant: "destructive" },
  "review.changes_requested": { label: "Changes Requested", variant: "outline" },
  "review.status_change": { label: "Status Changed", variant: "outline" },
  "knowledge_base.updated": { label: "KB Updated", variant: "secondary" },
  "knowledge_base.created": { label: "KB Created", variant: "secondary" },
  "reg_update.detected": { label: "Reg Update", variant: "default" },
  "user.login": { label: "Login", variant: "outline" },
  "user.logout": { label: "Logout", variant: "outline" },
  "member.invited": { label: "Member Invited", variant: "secondary" },
  "member.removed": { label: "Member Removed", variant: "destructive" },
  "settings.updated": { label: "Settings Updated", variant: "secondary" },
};

const AuditLog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const { toast } = useToast();

  // Handle URL-based filters on mount
  useEffect(() => {
    const filter = searchParams.get("filter");
    if (filter === "rejected") {
      setActionFilter("review.rejected");
    } else if (filter === "auto-reject") {
      setActionFilter("ad_copy.auto_rejected");
    }
  }, [searchParams]);

  const fetchAuditLogs = useCallback(async () => {
    try {
      setLoading(true);
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      // Get user's org ids
      const { data: memberships } = await supabase
        .from("organization_memberships")
        .select("organization_id")
        .eq("user_id", userData.user.id);

      if (!memberships || memberships.length === 0) {
        setEntries([]);
        return;
      }

      const orgIds = memberships.map((m) => m.organization_id);

      // Fetch audit logs
      const { data: logs, error } = await supabase
        .from("audit_log")
        .select("*")
        .in("organization_id", orgIds)
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      // Collect unique user ids for profile lookup
      const userIds = [...new Set((logs || []).map((l) => l.user_id).filter(Boolean))] as string[];
      const profileMap: Record<string, { name: string; email: string | null }> = {};

      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", userIds);

        if (profiles) {
          for (const p of profiles) {
            profileMap[p.id] = { name: p.full_name || p.email || "Unknown", email: p.email };
          }
        }
      }

      const mapped: AuditEntry[] = (logs || []).map((log) => ({
        id: log.id,
        action: log.action,
        entity_type: log.entity_type,
        entity_id: log.entity_id,
        user_id: log.user_id,
        user_name: log.user_id ? (profileMap[log.user_id]?.name || "Unknown") : "System",
        user_email: log.user_id ? (profileMap[log.user_id]?.email || null) : null,
        organization_id: log.organization_id,
        created_at: log.created_at,
        metadata_json: log.metadata_json as Record<string, any> | null,
      }));

      setEntries(mapped);
    } catch (err) {
      console.error("Failed to fetch audit logs:", err);
      toast({ title: "Error", description: "Failed to load audit logs.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const handleActionFilterChange = (value: string) => {
    setActionFilter(value);
    if (searchParams.has("filter")) {
      searchParams.delete("filter");
      setSearchParams(searchParams);
    }
  };

  const filteredLogs = entries.filter((entry) => {
    const matchesSearch =
      entry.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.user_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.entity_id || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.entity_type.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesAction =
      actionFilter === "all" ||
      (actionFilter.includes(".")
        ? entry.action === actionFilter
        : entry.action.startsWith(actionFilter + "."));

    return matchesSearch && matchesAction;
  });

  const getActionBadge = (action: string) => {
    const config = actionLabels[action] || { label: action, variant: "outline" as const };
    return (
      <Badge variant={config.variant} className="text-xs">
        {config.label}
      </Badge>
    );
  };

  const handleExport = async () => {
    if (filteredLogs.length === 0) {
      toast({ title: "Nothing to export", description: "No audit entries match your current filters." });
      return;
    }

    setExporting(true);
    try {
      const headers = [
        "Event ID",
        "Timestamp (UTC)",
        "Action",
        "Entity Type",
        "Entity ID",
        "Actor Name",
        "Actor Email",
        "Organization ID",
        "Metadata (JSON)",
      ];
      const rows = filteredLogs.map((entry) => [
        entry.id,
        new Date(entry.created_at).toISOString(),
        entry.action,
        entry.entity_type,
        entry.entity_id || "",
        entry.user_name,
        entry.user_email || "",
        entry.organization_id,
        entry.metadata_json ? JSON.stringify(entry.metadata_json) : "",
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `audit-log-${format(new Date(), "yyyy-MM-dd")}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({ title: "Export complete", description: `${filteredLogs.length} entries exported.` });
    } catch (err) {
      console.error("Export failed:", err);
      toast({ title: "Export failed", description: "Could not generate CSV.", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppSidebar>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                Audit Log
              </h1>
              <p className="text-muted-foreground mt-1">
                Track all compliance-related actions and changes.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={exporting || filteredLogs.length === 0}
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Export
            </Button>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <Card className="border border-border">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <div className="flex-1 min-w-[200px]">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by action, user, or entity..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <Select value={actionFilter} onValueChange={handleActionFilterChange}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Action Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Actions</SelectItem>
                    <SelectItem value="ad_copy">Ad Copy</SelectItem>
                    <SelectItem value="ad_copy.auto_rejected">Auto-Rejected Only</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                    <SelectItem value="review.rejected">Rejected Only</SelectItem>
                    <SelectItem value="review.approved">Approved Only</SelectItem>
                    <SelectItem value="knowledge_base">Knowledge Base</SelectItem>
                    <SelectItem value="reg_update">Reg Update</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="border border-border">
            <CardContent className="p-4 space-y-3">
              {loading ? (
                <div className="text-center py-12">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No audit entries found.
                </div>
              ) : (
                filteredLogs.map((entry) => {
                  const meta = entry.metadata_json || {};
                  const metaKeys = Object.keys(meta);
                  const hasMeta = metaKeys.length > 0;
                  return (
                    <Collapsible key={entry.id}>
                      <div className="rounded-lg border border-border bg-card hover:border-accent/40 transition-colors">
                        <CollapsibleTrigger className="w-full text-left p-4 group">
                          <div className="flex items-start justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-3 flex-wrap min-w-0">
                              {getActionBadge(entry.action)}
                              <div className="flex items-center gap-1.5 text-sm text-muted-foreground capitalize">
                                <FileText className="w-3.5 h-3.5" />
                                {entry.entity_type.replace(/_/g, " ")}
                              </div>
                              <div className="flex items-center gap-1.5 text-sm">
                                <User className="w-3.5 h-3.5 text-muted-foreground" />
                                <span className="font-medium">{entry.user_name}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Clock className="w-3 h-3" />
                                {format(new Date(entry.created_at), "MMM d, yyyy HH:mm:ss")}
                              </div>
                              <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                            </div>
                          </div>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="px-4 pb-4 pt-0 border-t border-border/50 mt-0">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-3">
                              <div className="flex items-start gap-2">
                                <Hash className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-muted-foreground">Event ID</p>
                                  <p className="font-mono break-all">{entry.id}</p>
                                </div>
                              </div>
                              <div className="flex items-start gap-2">
                                <FileText className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-muted-foreground">Entity ID</p>
                                  <p className="font-mono break-all">{entry.entity_id || "—"}</p>
                                </div>
                              </div>
                              <div className="flex items-start gap-2">
                                <Mail className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-muted-foreground">Actor email</p>
                                  <p className="font-medium break-all">{entry.user_email || "System"}</p>
                                </div>
                              </div>
                              <div className="flex items-start gap-2">
                                <Building2 className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-muted-foreground">Organization ID</p>
                                  <p className="font-mono break-all">{entry.organization_id}</p>
                                </div>
                              </div>
                              <div className="flex items-start gap-2">
                                <Clock className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-muted-foreground">Exact timestamp (UTC)</p>
                                  <p className="font-mono">{new Date(entry.created_at).toISOString()}</p>
                                </div>
                              </div>
                              <div className="flex items-start gap-2">
                                <Hash className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-muted-foreground">Action key</p>
                                  <p className="font-mono break-all">{entry.action}</p>
                                </div>
                              </div>
                            </div>

                            {hasMeta && (
                              <div className="mt-4">
                                <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                                  Event details
                                </p>
                                <div className="rounded-md border border-border/60 bg-muted/30 divide-y divide-border/40">
                                  {metaKeys.map((k) => {
                                    const v = (meta as any)[k];
                                    const isDiff = v && typeof v === "object" && "from" in v && "to" in v;
                                    return (
                                      <div key={k} className="grid grid-cols-3 gap-2 px-3 py-2 text-xs">
                                        <div className="text-muted-foreground capitalize col-span-1 break-words">
                                          {k.replace(/_/g, " ")}
                                        </div>
                                        <div className="col-span-2 break-words">
                                          {isDiff ? (
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <Badge variant="outline" className="font-mono text-[10px]">
                                                {String((v as any).from ?? "—")}
                                              </Badge>
                                              <span className="text-muted-foreground">→</span>
                                              <Badge variant="secondary" className="font-mono text-[10px]">
                                                {String((v as any).to ?? "—")}
                                              </Badge>
                                            </div>
                                          ) : typeof v === "object" ? (
                                            <pre className="font-mono text-[11px] whitespace-pre-wrap break-words">
                                              {JSON.stringify(v, null, 2)}
                                            </pre>
                                          ) : (
                                            <span className="font-medium">{String(v)}</span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </CollapsibleContent>
                      </div>
                    </Collapsible>
                  );
                })
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AppSidebar>
  );
};

export default AuditLog;
