import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { Navigate } from "react-router-dom";
import { Shield } from "lucide-react";
import { AdminUsersTab } from "@/components/dashboard/admin-console/AdminUsersTab";
import { AdminOrganizationsTab } from "@/components/dashboard/admin-console/AdminOrganizationsTab";
import { AdminSubscriptionsTab } from "@/components/dashboard/admin-console/AdminSubscriptionsTab";
import { AdminAuditTab } from "@/components/dashboard/admin-console/AdminAuditTab";
import { AdminPriceDiscrepanciesTab } from "@/components/dashboard/admin-console/AdminPriceDiscrepanciesTab";
import AppSidebar from "@/components/dashboard/AppSidebar";

const AdminConsole = () => {
  const { isSuperAdmin, loading } = useSuperAdmin();
  const [activeTab, setActiveTab] = useState("users");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <AppSidebar>
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
              <Shield className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">Admin Console</h1>
              <p className="text-sm text-muted-foreground">
                Super Admin Management
              </p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full max-w-2xl grid-cols-5">
              <TabsTrigger value="users">Users</TabsTrigger>
              <TabsTrigger value="organizations">Organizations</TabsTrigger>
              <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
              <TabsTrigger value="discrepancies">Discrepancies</TabsTrigger>
              <TabsTrigger value="audit">Audit Log</TabsTrigger>
            </TabsList>

            <TabsContent value="users" className="mt-6">
              <AdminUsersTab />
            </TabsContent>

            <TabsContent value="organizations" className="mt-6">
              <AdminOrganizationsTab />
            </TabsContent>

            <TabsContent value="subscriptions" className="mt-6">
              <AdminSubscriptionsTab />
            </TabsContent>

            <TabsContent value="discrepancies" className="mt-6">
              <AdminPriceDiscrepanciesTab />
            </TabsContent>

            <TabsContent value="audit" className="mt-6">
              <AdminAuditTab />
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </AppSidebar>
  );
};

export default AdminConsole;
