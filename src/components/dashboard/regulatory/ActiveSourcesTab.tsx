import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Pencil,
  Trash2,
  Globe,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  ShieldAlert,
  Search,
  Filter,
  ToggleLeft,
  ToggleRight,
  AlertTriangle,
  Network,
  Loader2,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Upload,
  Lock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { AddEditSourceDialog } from "./AddEditSourceDialog";
import { DeleteSourceDialog } from "./DeleteSourceDialog";
import { ManualContentDialog } from "./ManualContentDialog";
import { useUsageLimits } from "@/hooks/useUsageLimits";

interface RegSource {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  lastCheckedAt: string | null;
  territory: string;
  territory_id: string;
  frequency: string | null;
  successRate: number;
  totalRuns: number;
  lastStatus: "success" | "error" | "pending";
  consecutiveFailures: number;
  isFlagged: boolean;
  lastHealthCheckAt: string | null;
  parentSourceId?: string | null;
  autoDiscovered?: boolean;
  authRequired?: boolean;
}

interface ActiveSourcesTabProps {
  sources: RegSource[];
  onRefresh: () => void;
}

export function ActiveSourcesTab({ sources, onRefresh }: ActiveSourcesTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [territoryFilter, setTerritoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "disabled" | "flagged">("all");
  const [addEditDialogOpen, setAddEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState<RegSource | null>(null);
  const [discoveringFor, setDiscoveringFor] = useState<string | null>(null);
  const [expandedParents, setExpandedParents] = useState<Set<string>>(new Set());
  const [manualContentDialogOpen, setManualContentDialogOpen] = useState(false);
  const [manualContentSource, setManualContentSource] = useState<RegSource | null>(null);
  const { canAddRegSource, usage } = useUsageLimits();

  const territories = useMemo(
    () => [...new Set(sources.map((s) => s.territory))].sort(),
    [sources]
  );

  // Separate parent and child sources
  const parentSources = useMemo(() => {
    return sources.filter((s) => !s.parentSourceId);
  }, [sources]);

  const childSourcesByParent = useMemo(() => {
    const map: Record<string, RegSource[]> = {};
    sources.forEach((s) => {
      if (s.parentSourceId) {
        if (!map[s.parentSourceId]) map[s.parentSourceId] = [];
        map[s.parentSourceId].push(s);
      }
    });
    return map;
  }, [sources]);

  const filteredSources = useMemo(() => {
    return parentSources.filter((s) => {
      const matchesSearch =
        !searchQuery ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.url.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTerritory = territoryFilter === "all" || s.territory === territoryFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && s.enabled && !s.isFlagged) ||
        (statusFilter === "disabled" && !s.enabled) ||
        (statusFilter === "flagged" && s.isFlagged);
      return matchesSearch && matchesTerritory && matchesStatus;
    });
  }, [parentSources, searchQuery, territoryFilter, statusFilter]);

  const handleAddSource = () => {
    if (!canAddRegSource()) return;
    setSelectedSource(null);
    setAddEditDialogOpen(true);
  };

  const handleEditSource = (source: RegSource) => {
    setSelectedSource(source);
    setAddEditDialogOpen(true);
  };

  const handleDeleteSource = (source: RegSource) => {
    setSelectedSource(source);
    setDeleteDialogOpen(true);
  };

  const handleToggleEnabled = async (source: RegSource) => {
    try {
      const { error } = await supabase
        .from("reg_sources")
        .update({ enabled: !source.enabled, updated_at: new Date().toISOString() })
        .eq("id", source.id);
      if (error) throw error;
      toast.success(`Source ${source.enabled ? "disabled" : "enabled"}`);
      onRefresh();
    } catch (error) {
      toast.error("Failed to update source status");
    }
  };

  const handleDialogSuccess = () => {
    onRefresh();
  };

  const handleDiscoverSubpages = async (source: RegSource) => {
    setDiscoveringFor(source.id);
    try {
      const { data, error } = await supabase.functions.invoke("discover-subpages", {
        body: { source_id: source.id },
      });
      if (error) throw error;
      if (data?.success) {
        if (data.added > 0) {
          toast.success(`Discovered ${data.added} new subpages for ${source.name}`);
          setExpandedParents((prev) => new Set(prev).add(source.id));
          onRefresh();
        } else {
          toast.info(`No new subpages found (${data.discovered} URLs scanned, ${data.skipped_duplicates} already tracked)`);
        }
      } else {
        toast.error(data?.error || "Discovery failed");
      }
    } catch (error: any) {
      console.error("Discovery error:", error);
      toast.error("Failed to discover subpages");
    } finally {
      setDiscoveringFor(null);
    }
  };

  const handleBulkToggleChildren = async (parent: RegSource, enable: boolean) => {
    const children = childSourcesByParent[parent.id] || [];
    const targets = children.filter((c) => c.enabled !== enable);
    if (targets.length === 0) {
      toast.info(`All subpages are already ${enable ? "enabled" : "disabled"}`);
      return;
    }
    try {
      const { error } = await supabase
        .from("reg_sources")
        .update({ enabled: enable, updated_at: new Date().toISOString() })
        .in("id", targets.map((t) => t.id));
      if (error) throw error;
      toast.success(`${enable ? "Enabled" : "Disabled"} ${targets.length} subpage${targets.length !== 1 ? "s" : ""}`);
      onRefresh();
    } catch (error) {
      toast.error(`Failed to ${enable ? "enable" : "disable"} subpages`);
    }
  };

  const toggleExpanded = (sourceId: string) => {
    setExpandedParents((prev) => {
      const next = new Set(prev);
      if (next.has(sourceId)) next.delete(sourceId);
      else next.add(sourceId);
      return next;
    });
  };

  const activeCount = sources.filter((s) => s.enabled && !s.autoDiscovered).length;
  const flaggedCount = sources.filter((s) => s.isFlagged).length;
  const regSourcesLimit = usage?.regSources?.limit ?? 0;
  const regSourcesUsed = usage?.regSources?.used ?? 0;
  const discoveredCount = sources.filter((s) => s.autoDiscovered).length;

  return (
    <div className="space-y-6">
      {/* Usage bar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1 max-w-md">
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-muted-foreground">
                    Sources (manual)
                  </span>
                  <span className="font-semibold text-foreground">
                    {regSourcesUsed} / {regSourcesLimit}
                  </span>
                </div>
                <Progress
                  value={regSourcesLimit > 0 ? (regSourcesUsed / regSourcesLimit) * 100 : 0}
                  className="h-2"
                />
                {regSourcesUsed >= regSourcesLimit && (
                  <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Source limit reached. Upgrade your plan to add more.
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <div className="w-2 h-2 rounded-full bg-success" />
                  {activeCount} source{activeCount !== 1 ? "s" : ""}
                </div>
                {discoveredCount > 0 && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    {discoveredCount} discovered page{discoveredCount !== 1 ? "s" : ""}
                  </div>
                )}
                {flaggedCount > 0 && (
                  <div className="flex items-center gap-1.5 text-destructive">
                    <div className="w-2 h-2 rounded-full bg-destructive" />
                    {flaggedCount} flagged
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Filters + Add */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-col sm:flex-row items-start sm:items-center gap-3"
      >
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search sources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={territoryFilter} onValueChange={setTerritoryFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Territory" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Territories</SelectItem>
            {territories.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="disabled">Disabled</SelectItem>
            <SelectItem value="flagged">Flagged</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" onClick={handleAddSource} className="ml-auto">
          <Plus className="w-4 h-4 mr-2" />
          Add Source
        </Button>
      </motion.div>

      {/* Sources Table */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card>
          <CardContent className="p-0">
            {filteredSources.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <Globe className="w-12 h-12 mb-3 opacity-40" />
                <p className="font-medium">No sources found</p>
                <p className="text-sm mt-1">
                  {sources.length === 0
                    ? "Add your first regulatory source to start monitoring."
                    : "Try adjusting your filters."}
                </p>
                {sources.length === 0 && (
                  <Button size="sm" className="mt-4" onClick={handleAddSource}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Source
                  </Button>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Source</TableHead>
                    <TableHead>Territory</TableHead>
                    <TableHead className="hidden md:table-cell">Frequency</TableHead>
                    <TableHead className="hidden lg:table-cell">Health</TableHead>
                    <TableHead className="hidden md:table-cell">Last Checked</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSources.map((source) => {
                    const children = childSourcesByParent[source.id] || [];
                    const isExpanded = expandedParents.has(source.id);
                    const isDiscovering = discoveringFor === source.id;

                    return (
                      <>
                        <TableRow
                          key={source.id}
                          className={cn(
                            source.isFlagged && "bg-destructive/5"
                          )}
                        >
                          <TableCell>
                            <div className="flex items-center gap-2 min-w-0">
                              {/* Expand/collapse for sources with children */}
                              {children.length > 0 ? (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-5 w-5 flex-shrink-0"
                                  onClick={() => toggleExpanded(source.id)}
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  )}
                                </Button>
                              ) : (
                                <div className="w-5 flex-shrink-0" />
                              )}
                              {source.isFlagged ? (
                                <ShieldAlert className="w-4 h-4 text-destructive flex-shrink-0" />
                              ) : source.lastStatus === "success" ? (
                                <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                              ) : source.lastStatus === "error" ? (
                                <XCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                              ) : (
                                <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="font-medium text-sm truncate">{source.name}</p>
                                  {children.length > 0 && (
                                    <Badge variant="secondary" className="text-[10px] h-4 px-1.5">
                                      {children.length} subpage{children.length !== 1 ? "s" : ""}
                                    </Badge>
                                  )}
                                </div>
                                <a
                                  href={source.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-muted-foreground hover:text-primary truncate block max-w-[200px]"
                                >
                                  {source.url}
                                </a>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs whitespace-nowrap">
                              {source.territory}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <span className="text-sm capitalize text-muted-foreground">
                              {source.frequency || "—"}
                            </span>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            <div className="flex items-center gap-2">
                              <Progress
                                value={source.successRate}
                                className="h-1.5 w-16"
                              />
                              <span
                                className={cn(
                                  "text-xs font-medium",
                                  source.successRate >= 80
                                    ? "text-success"
                                    : source.successRate >= 50
                                    ? "text-warning"
                                    : "text-destructive"
                                )}
                              >
                                {source.successRate}%
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <span className="text-xs text-muted-foreground">
                              {source.lastCheckedAt
                                ? formatDistanceToNow(new Date(source.lastCheckedAt), {
                                    addSuffix: true,
                                  })
                                : "Never"}
                            </span>
                          </TableCell>
                          <TableCell>
                            {source.authRequired ? (
                              <Badge variant="outline" className="text-xs bg-warning/10 text-warning border-warning/20">
                                <Lock className="w-3 h-3 mr-1" />
                                Auth Required
                              </Badge>
                            ) : source.isFlagged ? (
                              <Badge variant="destructive" className="text-xs">
                                Flagged
                              </Badge>
                            ) : source.enabled ? (
                              <Badge className="text-xs bg-success/10 text-success border-success/20" variant="outline">
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs text-muted-foreground">
                                Disabled
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {source.authRequired && (
                                <TooltipProvider delayDuration={300}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-warning hover:text-warning"
                                        onClick={() => {
                                          setManualContentSource(source);
                                          setManualContentDialogOpen(true);
                                        }}
                                      >
                                        <Upload className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Upload Content Manually</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                              <TooltipProvider delayDuration={300}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() => handleDiscoverSubpages(source)}
                                      disabled={isDiscovering}
                                    >
                                      {isDiscovering ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                      ) : (
                                        <Network className="w-4 h-4" />
                                      )}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Discover Subpages</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              {children.length > 0 && (
                                <>
                                  <TooltipProvider delayDuration={300}>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8"
                                          onClick={() => handleBulkToggleChildren(source, false)}
                                          disabled={!children.some((c) => c.enabled)}
                                        >
                                          <ToggleLeft className="w-4 h-4 text-muted-foreground" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>Disable all subpages</TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                  <TooltipProvider delayDuration={300}>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8"
                                          onClick={() => handleBulkToggleChildren(source, true)}
                                          disabled={children.every((c) => c.enabled)}
                                        >
                                          <ToggleRight className="w-4 h-4 text-success" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>Enable all subpages</TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                </>
                              )}
                              <TooltipProvider delayDuration={300}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() => handleToggleEnabled(source)}
                                    >
                                      {source.enabled ? (
                                        <ToggleRight className="w-4 h-4 text-success" />
                                      ) : (
                                        <ToggleLeft className="w-4 h-4 text-muted-foreground" />
                                      )}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    {source.enabled ? "Disable" : "Enable"}
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider delayDuration={300}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() => handleEditSource(source)}
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Edit</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider delayDuration={300}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-destructive hover:text-destructive"
                                      onClick={() => handleDeleteSource(source)}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Delete</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider delayDuration={300}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <a
                                      href={source.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-accent transition-colors"
                                    >
                                      <ExternalLink className="w-4 h-4 text-muted-foreground" />
                                    </a>
                                  </TooltipTrigger>
                                  <TooltipContent>Open URL</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          </TableCell>
                        </TableRow>

                        {/* Child source rows */}
                        {isExpanded && children.map((child) => (
                          <TableRow
                            key={child.id}
                            className="bg-muted/30"
                          >
                            <TableCell>
                              <div className="flex items-center gap-2 min-w-0 pl-7">
                                <div className="w-px h-4 bg-border flex-shrink-0" />
                                {child.lastStatus === "success" ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />
                                ) : child.lastStatus === "error" ? (
                                  <XCircle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
                                ) : (
                                  <Clock className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <p className="text-sm truncate">{child.name}</p>
                                    {child.autoDiscovered && (
                                      <Sparkles className="w-3 h-3 text-primary/60 flex-shrink-0" />
                                    )}
                                  </div>
                                  <a
                                    href={child.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-muted-foreground hover:text-primary truncate block max-w-[200px]"
                                  >
                                    {child.url}
                                  </a>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="text-xs whitespace-nowrap">
                                {child.territory}
                              </Badge>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <span className="text-sm capitalize text-muted-foreground">
                                {child.frequency || "—"}
                              </span>
                            </TableCell>
                            <TableCell className="hidden lg:table-cell">
                              <div className="flex items-center gap-2">
                                <Progress value={child.successRate} className="h-1.5 w-16" />
                                <span className={cn("text-xs font-medium", child.successRate >= 80 ? "text-success" : child.successRate >= 50 ? "text-warning" : "text-destructive")}>
                                  {child.successRate}%
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <span className="text-xs text-muted-foreground">
                                {child.lastCheckedAt ? formatDistanceToNow(new Date(child.lastCheckedAt), { addSuffix: true }) : "Never"}
                              </span>
                            </TableCell>
                            <TableCell>
                              {child.enabled ? (
                                <Badge className="text-xs bg-success/10 text-success border-success/20" variant="outline">Active</Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs text-muted-foreground">Disabled</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <TooltipProvider delayDuration={300}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleToggleEnabled(child)}>
                                        {child.enabled ? <ToggleRight className="w-3.5 h-3.5 text-success" /> : <ToggleLeft className="w-3.5 h-3.5 text-muted-foreground" />}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>{child.enabled ? "Disable" : "Enable"}</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                                <TooltipProvider delayDuration={300}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDeleteSource(child)}>
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Delete</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                                <TooltipProvider delayDuration={300}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <a href={child.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center h-7 w-7 rounded-md hover:bg-accent transition-colors">
                                        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                                      </a>
                                    </TooltipTrigger>
                                    <TooltipContent>Open URL</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Dialogs */}
      <AddEditSourceDialog
        open={addEditDialogOpen}
        onOpenChange={setAddEditDialogOpen}
        source={selectedSource}
        onSuccess={handleDialogSuccess}
      />
      <DeleteSourceDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        source={selectedSource}
        onSuccess={handleDialogSuccess}
      />
      <ManualContentDialog
        open={manualContentDialogOpen}
        onOpenChange={setManualContentDialogOpen}
        source={manualContentSource}
        onSuccess={handleDialogSuccess}
      />
    </div>
  );
}
