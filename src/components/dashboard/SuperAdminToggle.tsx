import { useSuperAdmin, ViewAsRole } from "@/hooks/useSuperAdmin";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Shield } from "lucide-react";

const SuperAdminToggle = () => {
  const { isSuperAdmin, viewAsRole, setViewAsRole, loading } = useSuperAdmin();

  if (loading || !isSuperAdmin) return null;

  return (
    <div className="flex flex-col gap-2 p-3 bg-sidebar-accent rounded-lg border border-sidebar-border">
      <div className="flex items-center gap-2">
        <Shield className="w-4 h-4 text-sidebar-accent-foreground flex-shrink-0" />
        <span className="text-xs font-semibold text-sidebar-accent-foreground">Super Admin</span>
      </div>
      <Select value={viewAsRole} onValueChange={(v) => setViewAsRole(v as ViewAsRole)}>
        <SelectTrigger className="h-8 text-xs bg-sidebar border-sidebar-border text-sidebar-foreground">
          <SelectValue placeholder="View as..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="default" className="text-xs">
            <span className="flex items-center gap-2">
              <Shield className="w-3 h-3" />
              Super Admin
            </span>
          </SelectItem>
          <SelectItem value="admin" className="text-xs">Admin</SelectItem>
          <SelectItem value="marketer" className="text-xs">Marketer</SelectItem>
          <SelectItem value="compliance" className="text-xs">Compliance</SelectItem>
          <SelectItem value="viewer" className="text-xs">Viewer</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

export default SuperAdminToggle;
