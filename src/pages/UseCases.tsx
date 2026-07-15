import {
  Building2,
  CheckCircle2,
  Layers3,
  Megaphone,
  Network,
  ShieldCheck,
  Users,
  Workflow,
} from "lucide-react";
import { useParams } from "react-router-dom";
import MarketingDetailPage, {
  type MarketingFeature,
  type MarketingStep,
} from "@/components/marketing/MarketingDetailPage";

type UseCaseConfig = {
  canonical: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  title: string;
  highlightedText: string;
  description: string;
  features: MarketingFeature[];
  steps: MarketingStep[];
  primaryCta: { label: string; href: string };
};

const useCases: Record<string, UseCaseConfig> = {
  "compliance-teams": {
    canonical: "/use-cases/compliance-teams",
    seoTitle: "QINIX for Compliance Teams",
    seoDescription: "Centralise iGaming ad review, regulatory sources, policy research, audit history and team decisions in QINIX.",
    eyebrow: "Use case · Compliance teams",
    title: "Give compliance one",
    highlightedText: "controlled review workspace.",
    description: "Compliance teams can work from a shared queue, maintain regulatory and policy sources, research questions, document decisions and retain audit evidence without rebuilding the process in spreadsheets and email threads.",
    features: [
      { title: "Review ownership", description: "Assign and manage review work with status, risk and territory context.", icon: Users, href: "/auth?next=/dashboard/review-queue", linkLabel: "Open Review Queue" },
      { title: "Policy and source control", description: "Maintain internal policies, active regulatory sources and fallback rules in dedicated workspaces.", icon: ShieldCheck, href: "/auth?next=/dashboard/knowledge-base", linkLabel: "Open Knowledge Base" },
      { title: "Decision evidence", description: "Keep review actions, audit entries and exportable records available for follow-up and audit preparation.", icon: CheckCircle2, href: "/auth?next=/dashboard/audit-log", linkLabel: "Open Audit Log" },
    ],
    steps: [
      { title: "Centralise", description: "Bring incoming review work, policies and regulatory sources into the QINIX organization workspace." },
      { title: "Decide", description: "Use the queue and supporting source context to approve, request changes or retain the item for further review." },
      { title: "Evidence", description: "Use audit and reporting tools to retrieve the operational record behind completed decisions." },
    ],
    primaryCta: { label: "See the compliance workspace", href: "/auth?next=/dashboard/review-queue" },
  },
  "marketing-operations": {
    canonical: "/use-cases/marketing-operations",
    seoTitle: "QINIX for Marketing Operations",
    seoDescription: "Create channel-ready iGaming advertising content, submit it for review and track approved work through QINIX.",
    eyebrow: "Use case · Marketing operations",
    title: "Move campaigns from draft to approval with",
    highlightedText: "less operational friction.",
    description: "Marketing operations can create or enter ad content, select the correct channel format, submit work for compliance review, respond to requested changes and retain visibility of approved submissions.",
    features: [
      { title: "Channel-ready generation", description: "Create supported formats for search, social, email, push, SMS and display workflows.", icon: Megaphone, href: "/auth?next=/dashboard/ad-generator", linkLabel: "Open Ad Generator" },
      { title: "Submission tracking", description: "Follow marketing submissions through the review workflow and retain access to completed work.", icon: Workflow, href: "/auth?next=/dashboard/my-submissions", linkLabel: "View My Submissions" },
      { title: "Brand consistency", description: "Use Brand Hub and organization context to keep working content aligned with the active brand setup.", icon: Layers3, href: "/auth?next=/dashboard/brand-hub", linkLabel: "Open Brand Hub" },
    ],
    steps: [
      { title: "Prepare", description: "Generate a new variant or enter existing campaign content in the required channel format." },
      { title: "Submit", description: "Send the selected content into the shared review queue with its market and campaign context." },
      { title: "Track", description: "Use My Submissions to follow status and return to approved or completed content." },
    ],
    primaryCta: { label: "Open the marketing workspace", href: "/auth?next=/dashboard/ad-generator" },
  },
  "enterprise-operators": {
    canonical: "/use-cases/enterprise-operators",
    seoTitle: "QINIX for Enterprise iGaming Operators",
    seoDescription: "Manage organization access, territories, compliance review, analytics, billing and admin operations in QINIX.",
    eyebrow: "Use case · Enterprise operators",
    title: "Coordinate regulated marketing across",
    highlightedText: "teams and territories.",
    description: "Enterprise operators can manage organization members, role access, territories, review activity, regulatory monitoring, analytics, billing and administrative workflows from one application structure.",
    features: [
      { title: "Organization and roles", description: "Invite members and manage access through the team, settings and administrative modules.", icon: Building2, href: "/auth?next=/dashboard/team", linkLabel: "Open Team" },
      { title: "Territory operations", description: "Configure organization territories and use territory context throughout review and regulatory workflows.", icon: Network, href: "/auth?next=/dashboard/settings", linkLabel: "Manage territories" },
      { title: "Admin and reporting", description: "Use analytics, billing and the admin console according to the user's assigned role and organization access.", icon: ShieldCheck, href: "/auth?next=/dashboard/admin-console", linkLabel: "Open Admin Console" },
    ],
    steps: [
      { title: "Configure", description: "Set up the organization, territories, members, roles, brand information and subscription access." },
      { title: "Operate", description: "Run marketing, review, regulatory and training workflows inside the same organization boundary." },
      { title: "Govern", description: "Use analytics, audit logs, billing and administrative controls to manage the wider operation." },
    ],
    primaryCta: { label: "Talk to enterprise sales", href: "/contact" },
  },
  "multi-brand-groups": {
    canonical: "/use-cases/multi-brand-groups",
    seoTitle: "QINIX for Multi-Brand iGaming Groups",
    seoDescription: "Coordinate brand profiles, organizations, territories, review queues and compliance evidence across a multi-brand iGaming group."
    ,eyebrow: "Use case · Multi-brand groups",
    title: "Keep brand context separate while maintaining",
    highlightedText: "group-level control.",
    description: "Multi-brand groups can use organization and brand modules to retain the right operational context, while super-admin tooling supports organization switching and administrative oversight where the assigned role permits it.",
    features: [
      { title: "Brand profiles", description: "Maintain brand-specific working context in Brand Hub for supported campaign and content workflows.", icon: Layers3, href: "/auth?next=/dashboard/brand-hub", linkLabel: "Open Brand Hub" },
      { title: "Organization switching", description: "Super-admin users can switch organization context from the dashboard according to their access.", icon: Network, href: "/auth?next=/dashboard/admin-console", linkLabel: "Open Admin Console" },
      { title: "Shared governance", description: "Use team, role, audit and analytics modules to retain oversight without collapsing every brand into one undifferentiated process.", icon: ShieldCheck, href: "/auth?next=/dashboard/audit-log", linkLabel: "Open Audit Log" },
    ],
    steps: [
      { title: "Separate context", description: "Maintain the organization, brand and territory information required for each operating context." },
      { title: "Run workflows", description: "Use the same review, regulatory and reporting modules within the selected organization context." },
      { title: "Oversee", description: "Authorized administrators can review organization-level activity and switch context when required." },
    ],
    primaryCta: { label: "Discuss a multi-brand setup", href: "/contact" },
  },
};

const overviewConfig: UseCaseConfig = {
  canonical: "/use-cases",
  seoTitle: "QINIX Use Cases – Compliance, Marketing and Enterprise Operations",
  seoDescription: "See how compliance teams, marketing operations, enterprise operators and multi-brand groups use the QINIX workflow.",
  eyebrow: "Use cases",
  title: "A shared operating layer for",
  highlightedText: "regulated marketing teams.",
  description: "QINIX connects the workflows retained from Marcomp so compliance, marketing and operational teams can work from the same submission, source and decision context.",
  features: [
    { title: "Compliance teams", description: "Central review, policy sources, Ask Regulatory, audit evidence and role-aware workflows.", icon: ShieldCheck, href: "/use-cases/compliance-teams", linkLabel: "View compliance use case" },
    { title: "Marketing operations", description: "Channel-ready content generation, submission tracking, review feedback and brand context.", icon: Megaphone, href: "/use-cases/marketing-operations", linkLabel: "View marketing use case" },
    { title: "Enterprise operators", description: "Territories, organization access, billing, analytics and administrative oversight.", icon: Building2, href: "/use-cases/enterprise-operators", linkLabel: "View enterprise use case" },
    { title: "Multi-brand groups", description: "Brand and organization context with role-aware group administration.", icon: Layers3, href: "/use-cases/multi-brand-groups", linkLabel: "View multi-brand use case" },
  ],
  steps: [
    { title: "Share context", description: "Keep the submission, territory, brand, policy and source information in one connected workflow." },
    { title: "Work by role", description: "Users see the dashboard modules permitted by their organization role and feature access." },
    { title: "Retain evidence", description: "Completed work remains available through submissions, analytics, audit and training records." },
  ],
  primaryCta: { label: "Request a demo", href: "/contact" },
};

const UseCases = () => {
  const { slug } = useParams<{ slug?: string }>();
  const config = slug ? useCases[slug] : overviewConfig;

  if (!config) {
    return <MarketingDetailPage {...overviewConfig} />;
  }

  return <MarketingDetailPage {...config} />;
};

export default UseCases;
