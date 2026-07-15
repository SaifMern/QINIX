import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { 
  Building2, 
  Mail, 
  User, 
  Calendar, 
  MessageSquare,
  CheckCircle,
  Clock,
  XCircle,
  ExternalLink,
  Loader2,
  Shield
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { useNavigate } from "react-router-dom";

interface EnterpriseInquiry {
  id: string;
  name: string;
  email: string;
  company: string;
  message: string | null;
  status: string;
  organization_id: string | null;
  user_id: string | null;
  created_at: string;
  updated_at: string;
}

const statusConfig = {
  pending: { label: "Pending", icon: Clock, variant: "secondary" as const, color: "text-muted-foreground" },
  contacted: { label: "Contacted", icon: Mail, variant: "default" as const, color: "text-primary" },
  qualified: { label: "Qualified", icon: CheckCircle, variant: "default" as const, color: "text-success" },
  closed: { label: "Closed", icon: XCircle, variant: "outline" as const, color: "text-muted-foreground" },
};

const EnterpriseInquiries = () => {
  const navigate = useNavigate();
  const { isSuperAdmin, loading: superAdminLoading } = useSuperAdmin();
  const queryClient = useQueryClient();
  const [selectedInquiry, setSelectedInquiry] = useState<EnterpriseInquiry | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Redirect non-super-admins without changing the component's hook order.
  useEffect(() => {
    if (!superAdminLoading && !isSuperAdmin) {
      navigate("/dashboard", { replace: true });
    }
  }, [isSuperAdmin, navigate, superAdminLoading]);

  const { data: inquiries, isLoading } = useQuery({
    queryKey: ["enterprise-inquiries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enterprise_inquiries")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as EnterpriseInquiry[];
    },
    enabled: isSuperAdmin,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("enterprise_inquiries")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enterprise-inquiries"] });
      toast({
        title: "Status updated",
        description: "The inquiry status has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Could not update the inquiry status.",
        variant: "destructive",
      });
    },
  });

  const filteredInquiries = inquiries?.filter(
    (inquiry) => statusFilter === "all" || inquiry.status === statusFilter
  );

  const statusCounts = inquiries?.reduce(
    (acc, inquiry) => {
      acc[inquiry.status] = (acc[inquiry.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  ) || {};

  if (superAdminLoading) {
    return (
      <AppSidebar>
        <div className="p-6 max-w-6xl mx-auto">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-96 w-full" />
        </div>
      </AppSidebar>
    );
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <AppSidebar>
      <div className="p-6 max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="text-xs gap-1">
              <Shield className="w-3 h-3" />
              Super Admin Only
            </Badge>
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Building2 className="w-6 h-6" />
            Enterprise Inquiries
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage and respond to enterprise pricing requests.
          </p>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6"
        >
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="text-2xl font-bold">{inquiries?.length || 0}</p>
                </div>
                <Building2 className="w-8 h-8 text-muted-foreground/30" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold">{statusCounts.pending || 0}</p>
                </div>
                <Clock className="w-8 h-8 text-warning/30" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Contacted</p>
                  <p className="text-2xl font-bold">{statusCounts.contacted || 0}</p>
                </div>
                <Mail className="w-8 h-8 text-primary/30" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Qualified</p>
                  <p className="text-2xl font-bold">{statusCounts.qualified || 0}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-success/30" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Filter */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-4"
        >
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Inquiries</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="contacted">Contacted</SelectItem>
              <SelectItem value="qualified">Qualified</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        </motion.div>

        {/* Inquiries Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Inquiry Requests</CardTitle>
              <CardDescription>
                {filteredInquiries?.length || 0} inquiries found
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : filteredInquiries && filteredInquiries.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Company</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInquiries.map((inquiry) => {
                      const status = statusConfig[inquiry.status as keyof typeof statusConfig] || statusConfig.pending;
                      const StatusIcon = status.icon;
                      
                      return (
                        <TableRow key={inquiry.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                                <Building2 className="w-4 h-4 text-muted-foreground" />
                              </div>
                              <div>
                                <p className="font-medium">{inquiry.company}</p>
                                {inquiry.message && (
                                  <p className="text-xs text-muted-foreground truncate max-w-48">
                                    {inquiry.message}
                                  </p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm">{inquiry.name}</p>
                              <p className="text-xs text-muted-foreground">{inquiry.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={status.variant} className="gap-1">
                              <StatusIcon className="w-3 h-3" />
                              {status.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {format(new Date(inquiry.created_at), "MMM d, yyyy")}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedInquiry(inquiry)}
                              >
                                View
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                asChild
                              >
                                <a href={`mailto:${inquiry.email}`}>
                                  <Mail className="w-3 h-3 mr-1" />
                                  Email
                                </a>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12">
                  <Building2 className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">No enterprise inquiries yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Inquiry Detail Dialog */}
        <Dialog open={!!selectedInquiry} onOpenChange={() => setSelectedInquiry(null)}>
          <DialogContent className="sm:max-w-lg">
            {selectedInquiry && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    {selectedInquiry.company}
                  </DialogTitle>
                  <DialogDescription>
                    Submitted on {format(new Date(selectedInquiry.created_at), "MMMM d, yyyy 'at' h:mm a")}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Contact Name
                      </p>
                      <p className="font-medium">{selectedInquiry.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        Email
                      </p>
                      <a 
                        href={`mailto:${selectedInquiry.email}`}
                        className="font-medium text-primary hover:underline flex items-center gap-1"
                      >
                        {selectedInquiry.email}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                  
                  {selectedInquiry.message && (
                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1 mb-2">
                        <MessageSquare className="w-3 h-3" />
                        Message
                      </p>
                      <div className="bg-muted p-3 rounded-lg">
                        <p className="text-sm">{selectedInquiry.message}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Update Status</p>
                    <Select
                      value={selectedInquiry.status}
                      onValueChange={(value) => {
                        updateStatusMutation.mutate({ id: selectedInquiry.id, status: value });
                        setSelectedInquiry({ ...selectedInquiry, status: value });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="contacted">Contacted</SelectItem>
                        <SelectItem value="qualified">Qualified</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setSelectedInquiry(null)}>
                    Close
                  </Button>
                  <Button asChild>
                    <a href={`mailto:${selectedInquiry.email}?subject=QINIX Enterprise - Follow Up&body=Hi ${selectedInquiry.name},%0D%0A%0D%0AThank you for your interest in QINIX Enterprise...`}>
                      <Mail className="w-4 h-4 mr-2" />
                      Send Email
                    </a>
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppSidebar>
  );
};

export default EnterpriseInquiries;
