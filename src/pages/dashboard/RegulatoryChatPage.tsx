import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import AppSidebar from "@/components/dashboard/AppSidebar";
import RegulatoryChat from "@/components/dashboard/knowledge-base/RegulatoryChat";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";

const RegulatoryChatPage = () => {
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const orgId = await getCurrentOrganizationId();
      if (orgId) setOrganizationId(orgId);
    })();
  }, []);

  return (
    <AppSidebar>
      <div className="p-6 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            Ask Regulatory
          </h1>
          <p className="text-muted-foreground mt-1">
            Chat with the AI regulatory assistant to get instant answers about compliance policies.
          </p>
        </motion.div>

        <RegulatoryChat organizationId={organizationId} />
      </div>
    </AppSidebar>
  );
};

export default RegulatoryChatPage;
