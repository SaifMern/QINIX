import { BookOpen, Database, FilePlus2, Globe2, RefreshCw, Sparkles } from "lucide-react";
import MarketingDetailPage from "@/components/marketing/MarketingDetailPage";

const RegulatoryLibrary = () => (
  <MarketingDetailPage
    canonical="/regulatory-library"
    seoTitle="QINIX Regulatory Library and Active Sources"
    seoDescription="Manage regulatory sources, manual source content, fallback rules, organization policies and Ask Regulatory context in QINIX."
    eyebrow="Regulatory library"
    title="Maintain the source layer behind"
    highlightedText="your compliance workflow."
    description="The QINIX regulatory library page connects users to the source-management capabilities retained from Marcomp: active regulatory sources, manual content, fallback rules, organization policies and the Ask Regulatory research workspace."
    features={[
      { title: "Active sources", description: "View and manage the regulatory sources used by the organization's monitoring workflow.", icon: Globe2, href: "/auth?next=/dashboard/regulatory?tab=sources", linkLabel: "Open Active Sources" },
      { title: "Manual source content", description: "Add regulatory content manually when an official source cannot be monitored through the normal source configuration.", icon: FilePlus2, href: "/auth?next=/dashboard/regulatory?tab=sources", linkLabel: "Manage source content" },
      { title: "Fallback rules", description: "Maintain fallback rules in the regulatory workspace for source-specific operational handling.", icon: RefreshCw, href: "/auth?next=/dashboard/regulatory?tab=fallback", linkLabel: "Open fallback rules" },
      { title: "Organization policies", description: "Store internal policy documents and working guidance in the Knowledge Base.", icon: BookOpen, href: "/auth?next=/dashboard/knowledge-base", linkLabel: "Open Knowledge Base" },
      { title: "Regulatory monitoring", description: "Review detected changes and regulatory updates from the dedicated monitoring dashboard.", icon: Database, href: "/auth?next=/dashboard/regulatory", linkLabel: "Open Regulatory Monitor" },
      { title: "Ask Regulatory", description: "Use source and policy context to support natural-language compliance research inside the application.", icon: Sparkles, href: "/auth?next=/dashboard/regulatory-chat", linkLabel: "Open Ask Regulatory" },
    ]}
    steps={[
      { title: "Add sources", description: "Configure active sources, manual content and organization policies relevant to the markets your team reviews." },
      { title: "Monitor and research", description: "Use regulatory monitoring and Ask Regulatory to work with the maintained source set." },
      { title: "Apply in review", description: "Reviewers use the source context to support, verify and document operational decisions." },
    ]}
    primaryCta={{ label: "Open Regulatory Sources", href: "/auth?next=/dashboard/regulatory?tab=sources" }}
    secondaryCta={{ label: "View compliance coverage", href: "/compliance" }}
  />
);

export default RegulatoryLibrary;
