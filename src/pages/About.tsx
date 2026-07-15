import { Building2, FileCheck2, Globe2, ShieldCheck, Users, Workflow } from "lucide-react";
import MarketingDetailPage from "@/components/marketing/MarketingDetailPage";

const About = () => (
  <MarketingDetailPage
    canonical="/about"
    seoTitle="About QINIX – iGaming Compliance Workflow Software"
    seoDescription="QINIX is a compliance review workflow platform for regulated iGaming marketing operations."
    eyebrow="About QINIX"
    title="Built for the operational reality of"
    highlightedText="regulated iGaming marketing."
    description="QINIX is the production brand for the compliance workflow previously delivered through Marcomp. The product combines content preparation, review operations, regulatory sources, policy research, team controls and audit evidence in one application."
    features={[
      { title: "Workflow first", description: "The product is organised around the real movement of marketing content from creation and submission to review and documented decision.", icon: Workflow },
      { title: "Human-controlled compliance", description: "Automation and source-grounded assistance support reviewers; the user's compliance team retains final responsibility for decisions.", icon: ShieldCheck },
      { title: "Territory-aware operations", description: "Territory context is available across review, regulatory and organization settings for regulated market workflows.", icon: Globe2 },
      { title: "Operational evidence", description: "Audit logs, analytics, submissions and training records retain the history behind the team's work.", icon: FileCheck2 },
      { title: "Role-aware collaboration", description: "Team and administrator modules support organization roles, invitations and feature access.", icon: Users },
      { title: "Production SaaS structure", description: "Authentication, Supabase data services, Edge Functions, billing modules and deployment configuration remain part of the integrated project.", icon: Building2 },
    ]}
    primaryCta={{ label: "Contact QINIX", href: "/contact" }}
    secondaryCta={{ label: "Explore the product", href: "/product" }}
    note="For product, partnership, security or enterprise questions, use the contact page so the request reaches the correct operational workflow."
  />
);

export default About;
