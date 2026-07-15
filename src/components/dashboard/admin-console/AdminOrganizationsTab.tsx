import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Building2,
  RefreshCw,
  Loader2,
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { CreateOrganizationDialog } from "./CreateOrganizationDialog";
import { OrgMembersDialog } from "./OrgMembersDialog";

interface AdminOrg {
  id: string;
  name: string;
  slug: string;
  organization_type: string | null;
  created_at: string;
  member_count: number;
  plan: string | null;
}

type SortColumn = "name" | "slug" | "created_at" | "member_count";
type SortDirection = "asc" | "desc";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const ORG_TYPE_LABELS: Record<string, string> = {
  operator: "Operator",
  affiliate: "Affiliate",
  platform_provider: "Platform Provider",
  payment_provider: "Payment Provider",
  game_studio: "Game Studio",
  legal_firm: "Legal Firm",
  regulator: "Regulator",
  testing_lab: "Testing Lab",
  media_agency: "Media Agency",
  consultancy: "Consultancy",
  other: "Other",
};

export const AdminOrganizationsTab = () => {
  const [organizations, setOrganizations] = useState<AdminOrg[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [membersDialogOrg, setMembersDialogOrg] = useState<AdminOrg | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortColumn, setSortColumn] = useState<SortColumn>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
    setCurrentPage(1);
  };

  const SortIcon = ({ column }: { column: SortColumn }) => {
    if (sortColumn !== column) return <ArrowUpDown className="h-4 w-4 ml-1 opacity-50" />;
    return sortDirection === "asc" ? <ArrowUp className="h-4 w-4 ml-1" /> : <ArrowDown className="h-4 w-4 ml-1" />;
  };

  const filteredOrgs = useMemo(() => {
    let result = organizations;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (org) =>
          org.name.toLowerCase().includes(query) ||
          org.slug.toLowerCase().includes(query)
      );
    }

    result = [...result].sort((a, b) => {
      let comparison = 0;
      switch (sortColumn) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "slug":
          comparison = a.slug.localeCompare(b.slug);
          break;
        case "created_at":
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case "member_count":
          comparison = a.member_count - b.member_count;
          break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

    return result;
  }, [organizations, searchQuery, sortColumn, sortDirection]);

  const totalPages = Math.ceil(filteredOrgs.length / pageSize);

  const paginatedOrgs = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredOrgs.slice(startIndex, startIndex + pageSize);
  }, [filteredOrgs, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, pageSize]);

  const fetchOrganizations = async () => {
    setLoading(true);
    try {
      // Fetch organizations with member counts
      const { data: orgsData, error: orgsError } = await supabase
        .from("organizations")
        .select("id, name, slug, organization_type, created_at")
        .order("created_at", { ascending: false });

      if (orgsError) throw orgsError;

      // Fetch member counts per org
      const { data: membershipsData } = await supabase
        .from("organization_memberships")
        .select("organization_id");

      // Fetch subscriptions for plan info
      const { data: subsData } = await supabase
        .from("subscriptions")
        .select("organization_id, plan");

      const memberCounts: Record<string, number> = {};
      (membershipsData || []).forEach((m: any) => {
        memberCounts[m.organization_id] = (memberCounts[m.organization_id] || 0) + 1;
      });

      const planMap: Record<string, string> = {};
      (subsData || []).forEach((s: any) => {
        if (s.plan) planMap[s.organization_id] = s.plan;
      });

      const mapped: AdminOrg[] = (orgsData || []).map((org: any) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        organization_type: org.organization_type,
        created_at: org.created_at,
        member_count: memberCounts[org.id] || 0,
        plan: planMap[org.id] || null,
      }));

      setOrganizations(mapped);
    } catch (error) {
      console.error("Error fetching organizations:", error);
      toast.error("Failed to fetch organizations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, []);

  const getPlanBadge = (plan: string | null) => {
    if (!plan) return <Badge variant="outline" className="text-xs">No plan</Badge>;
    const colors: Record<string, string> = {
      free: "bg-muted text-muted-foreground",
      starter: "bg-primary/10 text-primary border-primary/20",
      pro: "bg-success/10 text-success border-success/20",
      business: "bg-warning/10 text-warning border-warning/20",
      enterprise: "bg-destructive/10 text-destructive border-destructive/20",
    };
    return (
      <Badge variant="outline" className={`text-xs capitalize ${colors[plan] || ""}`}>
        {plan}
      </Badge>
    );
  };

  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, filteredOrgs.length);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Organization Management</CardTitle>
          <CardDescription>View and manage all organizations</CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchOrganizations} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Organization
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or slug..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button className="flex items-center hover:text-foreground transition-colors" onClick={() => handleSort("name")}>
                      Organization <SortIcon column="name" />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button className="flex items-center hover:text-foreground transition-colors" onClick={() => handleSort("slug")}>
                      Slug <SortIcon column="slug" />
                    </button>
                  </TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>
                    <button className="flex items-center hover:text-foreground transition-colors" onClick={() => handleSort("member_count")}>
                      Members <SortIcon column="member_count" />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button className="flex items-center hover:text-foreground transition-colors" onClick={() => handleSort("created_at")}>
                      Created <SortIcon column="created_at" />
                    </button>
                  </TableHead>
                  <TableHead className="w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedOrgs.map((org) => (
                  <TableRow key={org.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                          <Building2 className="h-4 w-4 text-primary" />
                        </div>
                        <span className="font-medium">{org.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-sm">{org.slug}</TableCell>
                    <TableCell>
                      {org.organization_type ? (
                        <Badge variant="secondary" className="text-xs">
                          {ORG_TYPE_LABELS[org.organization_type] || org.organization_type}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>{getPlanBadge(org.plan)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm">
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        {org.member_count}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(org.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setMembersDialogOrg(org)}
                      >
                        <Users className="h-3.5 w-3.5 mr-1" />
                        Members
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {paginatedOrgs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      {searchQuery ? "No organizations match your search" : "No organizations found"}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            {filteredOrgs.length > 0 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t">
                <div className="text-sm text-muted-foreground">
                  Showing {startIndex}–{endIndex} of {filteredOrgs.length} organizations
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Rows per page:</span>
                    <Select value={pageSize.toString()} onValueChange={(val) => setPageSize(Number(val))}>
                      <SelectTrigger className="w-[70px] h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAGE_SIZE_OPTIONS.map((size) => (
                          <SelectItem key={size} value={size.toString()}>
                            {size}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm text-muted-foreground px-2">
                      Page {currentPage} of {totalPages || 1}
                    </span>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>

      <CreateOrganizationDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={fetchOrganizations}
      />

      {membersDialogOrg && (
        <OrgMembersDialog
          open={!!membersDialogOrg}
          onOpenChange={(open) => !open && setMembersDialogOrg(null)}
          organizationId={membersDialogOrg.id}
          organizationName={membersDialogOrg.name}
          onSuccess={fetchOrganizations}
        />
      )}
    </Card>
  );
};
