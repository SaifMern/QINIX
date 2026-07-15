import { BarChart3, ClipboardList, Download, Filter, GraduationCap, TrendingUp } from "lucide-react";
import MarketingDetailPage from "@/components/marketing/MarketingDetailPage";

const Reporting = () => (
  <MarketingDetailPage
    canonical="/product/reporting"
    seoTitle="QINIX Reporting – Compliance Analytics and Audit Logs"
    seoDescription="Use QINIX compliance analytics, audit logs, training records and CSV exports to review operational performance and retain evidence."
    eyebrow="Reporting"
    title="Turn review activity into"
    highlightedText="usable compliance evidence."
    description="QINIX reporting connects the analytics, audit and training modules already present in the Marcomp workflow. Teams can review trends, filter operational records and export supported datasets for internal or regulator-facing work."
    features={[
      { title: "Compliance analytics", description: "Review compliance score trends, enforcement signals, violation categories and related operational indicators.", icon: BarChart3, href: "/auth?next=/dashboard/compliance-analytics", linkLabel: "Open Analytics" },
      { title: "Audit log", description: "Filter organization activity and review records from the central audit workspace.", icon: ClipboardList, href: "/auth?next=/dashboard/audit-log", linkLabel: "Open Audit Log" },
      { title: "CSV export", description: "Export matching audit entries and archived training records from the supported dashboard modules.", icon: Download, href: "/auth?next=/dashboard/audit-log", linkLabel: "Export audit records" },
      { title: "Operational filters", description: "Use available status, action, user, date and category controls to narrow reporting views.", icon: Filter, href: "/auth?next=/dashboard/audit-log", linkLabel: "Use report filters" },
      { title: "Training records", description: "Track assigned and archived training activity and retain exportable proof-of-work records.", icon: GraduationCap, href: "/auth?next=/dashboard/training-logs", linkLabel: "Open Training Logs" },
      { title: "Trend visibility", description: "Use dashboard and analytics views to monitor approval, rejection, risk and workflow movement over time.", icon: TrendingUp, href: "/auth?next=/dashboard", linkLabel: "Open Overview" },
    ]}
    steps={[
      { title: "Capture", description: "Review, regulatory and training actions are recorded by their operational modules as teams work." },
      { title: "Analyse", description: "Analytics and filtered audit views turn those records into trends, counts and reviewable evidence." },
      { title: "Export", description: "Supported CSV exports make selected records available for internal reporting and audit preparation." },
    ]}
    primaryCta={{ label: "Open Reporting", href: "/auth?next=/dashboard/compliance-analytics" }}
    secondaryCta={{ label: "Read the reporting guide", href: "/docs" }}
  />
);

export default Reporting;
