import { Archive, CheckCircle2, FileInput, History, ListChecks, Users } from "lucide-react";
import MarketingDetailPage from "@/components/marketing/MarketingDetailPage";

const ReviewWorkflow = () => (
  <MarketingDetailPage
    canonical="/product/review-workflow"
    seoTitle="QINIX Review Workflow – iGaming Ad Approvals"
    seoDescription="See how QINIX routes iGaming advertising content from submission through review, changes, approval and audit-ready history."
    eyebrow="Review workflow"
    title="Move every submission through a"
    highlightedText="controlled decision process."
    description="The QINIX review workflow is the operational flow retained from Marcomp: content enters a shared queue, reviewers work with territory and risk context, decisions are recorded, and approved items remain available for downstream use."
    features={[
      { title: "Structured submission", description: "Submit generated or manually entered content with format, territory, brand and campaign context.", icon: FileInput, href: "/auth?next=/dashboard/ad-generator", linkLabel: "Create a submission" },
      { title: "Central review queue", description: "Filter and manage new, in-review, changes-requested, approved and archived work from one board.", icon: ListChecks, href: "/auth?next=/dashboard/review-queue", linkLabel: "Open the queue" },
      { title: "Assignee visibility", description: "Review items carry assignee and organization context so teams can see ownership and pending work.", icon: Users, href: "/auth?next=/dashboard/team", linkLabel: "Open team management" },
      { title: "Decision actions", description: "Reviewers can approve, request changes, reject where supported, or archive items while retaining the decision trail.", icon: CheckCircle2, href: "/auth?next=/dashboard/review-queue", linkLabel: "Review submissions" },
      { title: "Audit history", description: "Activity and decision records are available in the Audit Log, with filters and CSV export for matching entries.", icon: History, href: "/auth?next=/dashboard/audit-log", linkLabel: "Open Audit Log" },
      { title: "Archived records", description: "Completed work remains separated from active review while still being available for operational history and reporting.", icon: Archive, href: "/auth?next=/dashboard/my-submissions", linkLabel: "View submissions" },
    ]}
    steps={[
      { title: "Submit", description: "Marketing creates or imports the content and supplies the market, channel and campaign information needed by reviewers." },
      { title: "Review", description: "Compliance assesses the item, checks source material, assigns work and records the decision or requested changes." },
      { title: "Retain", description: "Approved and completed decisions remain available through submissions, analytics and audit history." },
    ]}
    primaryCta={{ label: "Open the Review Queue", href: "/auth?next=/dashboard/review-queue" }}
    secondaryCta={{ label: "Read review documentation", href: "/docs" }}
  />
);

export default ReviewWorkflow;
