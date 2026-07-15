import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import {
  SUPER_ADMIN_ORG_OVERRIDE_KEY,
  DEMO_COMPANY_ORG_ID,
} from "@/lib/currentOrganization";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2 } from "lucide-react";

interface Props {
  /** Called after the selected org changes so parent can refetch. */
  onChange?: (orgId: string) => void;
}

interface Org {
  id: string;
  name: string;
}

export const SuperAdminOrgSwitcher = ({ onChange }: Props) => {
  const { isSuperAdmin } = useSuperAdmin();
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [value, setValue] = useState<string>(() => {
    if (typeof window === "undefined") return DEMO_COMPANY_ORG_ID;
    return (
      window.localStorage.getItem(SUPER_ADMIN_ORG_OVERRIDE_KEY) ||
      DEMO_COMPANY_ORG_ID
    );
  });

  useEffect(() => {
    if (!isSuperAdmin) return;
    (async () => {
      const { data } = await supabase
        .from("organizations")
        .select("id, name")
        .order("name", { ascending: true });
      setOrgs((data as Org[]) || []);
    })();
  }, [isSuperAdmin]);

  if (!isSuperAdmin) return null;

  const handleChange = (next: string) => {
    setValue(next);
    if (next === DEMO_COMPANY_ORG_ID) {
      window.localStorage.removeItem(SUPER_ADMIN_ORG_OVERRIDE_KEY);
    } else {
      window.localStorage.setItem(SUPER_ADMIN_ORG_OVERRIDE_KEY, next);
    }
    onChange?.(next);
  };

  return (
    <div className="flex items-center gap-2 w-full">
      <Building2 className="h-4 w-4 text-sidebar-foreground/70 flex-shrink-0" />
      <Select value={value} onValueChange={handleChange}>
        <SelectTrigger className="h-9 flex-1 min-w-0 bg-sidebar-accent border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/50 focus:ring-sidebar-ring">
          <SelectValue placeholder="Choose organization" />
        </SelectTrigger>
        <SelectContent className="bg-sidebar border-sidebar-border text-sidebar-foreground">
          {orgs.map((o) => (
            <SelectItem
              key={o.id}
              value={o.id}
              className="focus:bg-sidebar-accent focus:text-sidebar-accent-foreground data-[highlighted]:bg-sidebar-accent data-[highlighted]:text-sidebar-accent-foreground"
            >
              {o.name}
              {o.id === DEMO_COMPANY_ORG_ID ? " (default)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
