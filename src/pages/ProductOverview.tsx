import {
  BarChart3,
  BookOpen,
  FileCheck2,
  ListChecks,
  MonitorCheck,
  Sparkles,
} from "lucide-react";
import MarketingDetailPage from "@/components/marketing/MarketingDetailPage";

const ProductOverview = () => (
  <MarketingDetailPage
    canonical="/product"
    seoTitle="QINIX Product Overview – iGaming Compliance Workflow"
    seoDescription="Explore the QINIX compliance workflow: ad generation, review queue, regulatory monitoring, knowledge base, Ask Regulatory, analytics and audit logs."
    eyebrow="Product overview"
    title="One workspace for regulated iGaming"
    highlightedText="marketing operations."
    description="QINIX brings Marcomp's operational compliance workflow into the QINIX product experience. Teams can create and submit advertising content, route it through review, monitor regulatory sources, consult organization policies, and keep a complete decision record."
    features={[
      {
        title: "Ad Generator",
        description: "Create channel-specific variants for search, social, email, push, SMS and display formats, then submit the selected output into the review workflow.",
        icon: Sparkles,
        href: "/auth?next=/dashboard/ad-generator",
        linkLabel: "Open Ad Generator",
      },
      {
        title: "Review Queue",
        description: "Manage new, in-review, changes-requested, approved and archived items with territory, risk and assignee context.",
        icon: ListChecks,
        href: "/auth?next=/dashboard/review-queue",
        linkLabel: "Open Review Queue",
      },
      {
        title: "Regulatory Monitor",
        description: "Track active sources, regulatory changes, fallback rules and manual source content from the compliance workspace.",
        icon: MonitorCheck,
        href: "/auth?next=/dashboard/regulatory",
        linkLabel: "Open Regulatory Monitor",
      },
      {
        title: "Knowledge Base",
        description: "Store organization policies and supporting documents so review teams and Ask Regulatory can work from approved source material.",
        icon: BookOpen,
        href: "/auth?next=/dashboard/knowledge-base",
        linkLabel: "Open Knowledge Base",
      },
      {
        title: "Ask Regulatory",
        description: "Ask natural-language compliance questions grounded in the organization's knowledge base and active regulatory sources.",
        icon: FileCheck2,
        href: "/auth?next=/dashboard/regulatory-chat",
        linkLabel: "Open Ask Regulatory",
      },
      {
        title: "Analytics and audit",
        description: "Review compliance trends, enforcement signals, training outcomes and immutable audit entries, with CSV export where available.",
        icon: BarChart3,
        href: "/auth?next=/dashboard/compliance-analytics",
        linkLabel: "Open Analytics",
      },
    ]}
    steps={[
      { title: "Create or submit", description: "Generate a channel-ready ad or enter existing creative manually, then attach the relevant territory and context." },
      { title: "Review and decide", description: "The queue gives reviewers one place to assess risk, request changes, approve or archive the submission." },
      { title: "Document and report", description: "Decisions, source references, activity and training records remain available through analytics and audit tools." },
    ]}
    primaryCta={{ label: "Sign in to QINIX", href: "/auth" }}
    secondaryCta={{ label: "Read the platform guide", href: "/docs" }}
  />
);

export default ProductOverview;
