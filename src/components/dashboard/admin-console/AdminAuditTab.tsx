import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RefreshCw, Loader2, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface AuditEntry {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  user_id: string | null;
  organization_id: string;
  created_at: string;
  metadata_json: Record<string, unknown> | null;
}

interface AuditMetadata {
  super_admin_action?: boolean;
  before_state?: unknown;
  after_state?: unknown;
  user_email?: string;
  changes?: unknown;
}

export const AdminAuditTab = () => {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const fetchAuditLog = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      // Filter for super admin actions only
      if (filter === "super_admin") {
        query = query.contains("metadata_json", { super_admin_action: true });
      }

      const { data, error } = await query;
      if (error) throw error;
      setEntries((data || []) as AuditEntry[]);
    } catch (error) {
      console.error("Error fetching audit log:", error);
      toast.error("Failed to fetch audit log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLog();
  }, [filter]);

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const getMetadata = (entry: AuditEntry): AuditMetadata => {
    return (entry.metadata_json || {}) as AuditMetadata;
  };

  const getActionBadge = (action: string, isSuperAdmin: boolean) => {
    const baseClass = isSuperAdmin ? "bg-destructive/20 text-destructive border-destructive/30" : "";
    
    if (action.includes("created")) {
      return <Badge variant="outline" className={`bg-primary/10 text-primary border-primary/30 ${baseClass}`}>{action}</Badge>;
    }
    if (action.includes("deleted")) {
      return <Badge variant="destructive" className={baseClass}>{action}</Badge>;
    }
    if (action.includes("banned") || action.includes("disabled")) {
      return <Badge variant="secondary" className={baseClass}>{action}</Badge>;
    }
    if (action.includes("reactivated")) {
      return <Badge variant="outline" className={`bg-accent text-accent-foreground ${baseClass}`}>{action}</Badge>;
    }
    return <Badge variant="outline" className={baseClass}>{action}</Badge>;
  };

  const renderStateComparison = (metadata: AuditMetadata) => {
    if (!metadata?.before_state && !metadata?.after_state) {
      return null;
    }

    return (
      <div className="grid grid-cols-2 gap-4 mt-2 text-xs">
        {metadata.before_state && (
          <div className="bg-destructive/10 p-3 rounded border border-destructive/30">
            <div className="font-medium text-destructive mb-1">Before</div>
            <pre className="overflow-auto max-h-40 text-muted-foreground">
              {JSON.stringify(metadata.before_state, null, 2)}
            </pre>
          </div>
        )}
        {metadata.after_state && (
          <div className="bg-primary/10 p-3 rounded border border-primary/30">
            <div className="font-medium text-primary mb-1">After</div>
            <pre className="overflow-auto max-h-40 text-muted-foreground">
              {JSON.stringify(metadata.after_state, null, 2)}
            </pre>
          </div>
        )}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Super Admin Audit Log</CardTitle>
          <CardDescription>
            Full audit trail of administrative actions with before/after states
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="super_admin">Super Admin Only</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={fetchAuditLog} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[30px]"></TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => {
                const metadata = getMetadata(entry);
                const isSuperAdmin = metadata.super_admin_action === true;
                const hasDetails = metadata.before_state || metadata.after_state;
                const isExpanded = expandedRows.has(entry.id);

                return (
                  <Collapsible key={entry.id} open={isExpanded} onOpenChange={() => toggleRow(entry.id)} asChild>
                    <>
                      <TableRow className={isSuperAdmin ? "bg-destructive/5" : ""}>
                        <TableCell>
                          {hasDetails && (
                            <CollapsibleTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-6 w-6">
                                {isExpanded ? (
                                  <ChevronDown className="h-4 w-4" />
                                ) : (
                                  <ChevronRight className="h-4 w-4" />
                                )}
                              </Button>
                            </CollapsibleTrigger>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getActionBadge(entry.action, isSuperAdmin)}
                            {isSuperAdmin && (
                              <Badge variant="destructive" className="text-xs">SA</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <span className="font-medium">{entry.entity_type}</span>
                            {entry.entity_id && (
                              <span className="text-muted-foreground ml-1 text-xs">
                                ({entry.entity_id.slice(0, 8)}...)
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {metadata.user_email || "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(entry.created_at), "MMM d, yyyy HH:mm")}
                        </TableCell>
                      </TableRow>
                      {hasDetails && (
                        <CollapsibleContent asChild>
                          <TableRow>
                            <TableCell colSpan={5} className="bg-muted/30 px-8 py-4">
                              {renderStateComparison(metadata)}
                            </TableCell>
                          </TableRow>
                        </CollapsibleContent>
                      )}
                    </>
                  </Collapsible>
                );
              })}
              {entries.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No audit entries found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};
