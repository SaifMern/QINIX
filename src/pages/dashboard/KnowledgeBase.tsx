import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Plus, 
  Search, 
  FileText, 
  Calendar, 
  Tag,
  Globe,
  Layers,
  Eye,
  Shield,
  Loader2,
  Sparkles
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RegulatoryChat from "@/components/dashboard/knowledge-base/RegulatoryChat";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import AppSidebar from "@/components/dashboard/AppSidebar";
import AddPolicyDialog from "@/components/dashboard/knowledge-base/AddPolicyDialog";
import PolicyViewerDrawer from "@/components/dashboard/knowledge-base/PolicyViewerDrawer";
import { useRoleAccess } from "@/hooks/useRoleAccess";
import { supabase } from "@/integrations/supabase/client";
import { useOrgTerritories } from "@/hooks/useOrgTerritories";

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

// Territories are now fetched dynamically via useOrgTerritories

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

const KnowledgeBase = () => {
  const { territories: orgTerritories } = useOrgTerritories();
  const [docs, setDocs] = useState<PolicyDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [territoryFilter, setTerritoryFilter] = useState<string>("all");
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<PolicyDoc | null>(null);
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyDoc | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  
  const { canEditKnowledgeBase, currentRole } = useRoleAccess();
  const canEdit = canEditKnowledgeBase();
  const isMarketer = currentRole === "marketer";
  const canUseChat = currentRole === "compliance" || currentRole === "admin" || currentRole === "default";

  useEffect(() => {
    fetchDocs();
  }, []);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const orgId = await getCurrentOrganizationId();
      if (!orgId) return;
      setOrganizationId(orgId);

      const { data, error } = await supabase
        .from("knowledge_base_docs")
        .select(`
          id,
          title,
          content_text,
          channel,
          product_type,
          version,
          effective_date,
          attachment_path,
          updated_at,
          territories!knowledge_base_docs_territory_id_fkey (
            code,
            name
          )
        `)
        .eq("organization_id", orgId)
        .eq("is_active", true)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      const formattedDocs: PolicyDoc[] = (data || []).map(doc => ({
        id: doc.id,
        title: doc.title,
        content_text: doc.content_text,
        territory_name: doc.territories?.name || "General",
        territory_code: doc.territories?.code || "",
        channel: doc.channel,
        product_type: doc.product_type,
        version: doc.version,
        effective_date: doc.effective_date,
        attachment_path: doc.attachment_path,
        updated_at: doc.updated_at,
      }));

      setDocs(formattedDocs);
    } catch (error) {
      console.error("Error fetching docs:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDocs = docs.filter((doc) => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          doc.content_text.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTerritory = territoryFilter === "all" || doc.territory_code === territoryFilter;
    const matchesChannel = channelFilter === "all" || doc.channel === channelFilter;
    
    return matchesSearch && matchesTerritory && matchesChannel;
  });

  // Group docs by territory for marketers
  const docsByTerritory = filteredDocs.reduce((acc, doc) => {
    const territory = doc.territory_name || "General";
    if (!acc[territory]) acc[territory] = [];
    acc[territory].push(doc);
    return acc;
  }, {} as Record<string, PolicyDoc[]>);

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
                Knowledge Base
              </h1>
              <p className="text-muted-foreground mt-1">
                {isMarketer 
                  ? "View advertising guidelines and approved practices by territory."
                  : "Manage compliance rules and policy documents by territory and channel."
                }
              </p>
            </div>
            {canEdit && (
              <Button variant="default" size="sm" onClick={() => setShowAddDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Policy
              </Button>
            )}
          </div>
        </motion.div>

        <div className="w-full">
          <div>

        {/* Read-only notice for marketers */}
        {isMarketer && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Alert>
              <Eye className="h-4 w-4" />
              <AlertDescription>
                <strong>View-only access.</strong> Click on any policy to view advertising guidelines and approved practices.
                Contact your compliance team to request changes.
              </AlertDescription>
            </Alert>
          </motion.div>
        )}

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
                      placeholder="Search documents..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <Select value={territoryFilter} onValueChange={setTerritoryFilter}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Territory" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Territories</SelectItem>
                    {orgTerritories.map((t) => (
                      <SelectItem key={t.code} value={t.code}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={channelFilter} onValueChange={setChannelFilter}>
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Channel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Channels</SelectItem>
                    <SelectItem value="search_ads">Search Ads</SelectItem>
                    <SelectItem value="social">Social Media</SelectItem>
                    <SelectItem value="display">Display</SelectItem>
                    <SelectItem value="landing_page">Landing Page</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                    <SelectItem value="affiliate">Affiliate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* Territory Sections for Marketers */}
        {!loading && isMarketer && Object.keys(docsByTerritory).length > 0 && (
          <div className="space-y-8">
            {Object.entries(docsByTerritory).map(([territory, territoryDocs], idx) => (
              <motion.div
                key={territory}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + idx * 0.05 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <Globe className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-semibold text-foreground">{territory}</h2>
                  <Badge variant="outline" className="text-xs">
                    {territoryDocs.length} {territoryDocs.length === 1 ? "policy" : "policies"}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {territoryDocs.map((doc) => (
                    <PolicyCard 
                      key={doc.id} 
                      doc={doc} 
                      onClick={() => setSelectedPolicy(doc)}
                      canEdit={canEdit}
                    />
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Standard Grid for Compliance */}
        {!loading && !isMarketer && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {filteredDocs.map((doc, index) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.05 }}
              >
                <PolicyCard 
                  doc={doc} 
                  onClick={() => setSelectedPolicy(doc)}
                  canEdit={canEdit}
                />
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Empty State */}
        {!loading && filteredDocs.length === 0 && (
          <Card className="border border-dashed border-border">
            <CardContent className="p-8 text-center">
              <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">
                No documents found matching your filters.
              </p>
              {canEdit && (
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => setShowAddDialog(true)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add your first policy document
                </Button>
              )}
            </CardContent>
          </Card>
        )}
          </div>
        </div>

      </div>

      {/* Add / Edit Policy Dialog */}
      <AddPolicyDialog
        open={showAddDialog || !!editingPolicy}
        onOpenChange={(open) => {
          if (!open) {
            setShowAddDialog(false);
            setEditingPolicy(null);
          }
        }}
        onSuccess={fetchDocs}
        policy={
          editingPolicy
            ? {
                id: editingPolicy.id,
                title: editingPolicy.title,
                content_text: editingPolicy.content_text,
                territory_code: editingPolicy.territory_code,
                channel: editingPolicy.channel,
                product_type: editingPolicy.product_type,
                effective_date: editingPolicy.effective_date,
                attachment_path: editingPolicy.attachment_path,
                version: editingPolicy.version,
              }
            : null
        }
      />

      {/* Policy Viewer Drawer */}
      <PolicyViewerDrawer
        open={!!selectedPolicy}
        onOpenChange={(open) => !open && setSelectedPolicy(null)}
        policy={selectedPolicy}
        canEdit={canEdit}
        onEdit={(p) => {
          setSelectedPolicy(null);
          setEditingPolicy(p);
        }}
        onDeleted={() => {
          setSelectedPolicy(null);
          fetchDocs();
        }}
      />

    </AppSidebar>
  );
};

// Policy Card Component
const PolicyCard = ({ 
  doc, 
  onClick,
  canEdit 
}: { 
  doc: PolicyDoc; 
  onClick: () => void;
  canEdit: boolean;
}) => (
  <Card 
    className="border border-border hover:border-primary/30 transition-all cursor-pointer group h-full"
    onClick={onClick}
  >
    <CardContent className="p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 rounded-lg bg-muted">
          <FileText className="w-5 h-5 text-muted-foreground" />
        </div>
        {doc.attachment_path && (
          <Badge variant="secondary" className="text-xs">
            PDF
          </Badge>
        )}
      </div>

      <h3 className="font-medium text-foreground mb-3 line-clamp-2">
        {doc.title}
      </h3>

      <div className="flex flex-wrap gap-2 mb-4">
        <Badge variant="outline" className="text-xs">
          <Globe className="w-3 h-3 mr-1" />
          {doc.territory_name}
        </Badge>
        {doc.channel && (
          <Badge variant="secondary" className="text-xs">
            <Layers className="w-3 h-3 mr-1" />
            {channelLabels[doc.channel] || doc.channel}
          </Badge>
        )}
        {doc.product_type && (
          <Badge variant="secondary" className="text-xs">
            <Tag className="w-3 h-3 mr-1" />
            {productTypeLabels[doc.product_type] || doc.product_type}
          </Badge>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 border-t border-border">
        <span>Version {doc.version}</span>
        {doc.effective_date && (
          <div className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            <span>Effective: {doc.effective_date}</span>
          </div>
        )}
      </div>
    </CardContent>
  </Card>
);

export default KnowledgeBase;
