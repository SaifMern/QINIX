import { BookOpen, FileSearch, History, MessageSquareText, Quote, ShieldCheck } from "lucide-react";
import MarketingDetailPage from "@/components/marketing/MarketingDetailPage";

const AskRegulatory = () => (
  <MarketingDetailPage
    canonical="/product/ask-regulatory"
    seoTitle="Ask Regulatory – QINIX Compliance Assistant"
    seoDescription="Ask compliance questions against your QINIX knowledge base and active regulatory sources, with source-grounded answers and conversation history."
    eyebrow="Ask Regulatory"
    title="Ask compliance questions against"
    highlightedText="your approved source material."
    description="Ask Regulatory is the in-product workspace retained from Marcomp. It uses the organization's Knowledge Base and active regulatory sources to support compliance research, while final decisions remain with the review team."
    features={[
      { title: "Natural-language questions", description: "Teams can ask practical policy and regulatory questions without manually searching every uploaded document.", icon: MessageSquareText, href: "/auth?next=/dashboard/regulatory-chat", linkLabel: "Open Ask Regulatory" },
      { title: "Knowledge Base grounding", description: "Answers can use policies and documents managed by the organization in the Knowledge Base.", icon: BookOpen, href: "/auth?next=/dashboard/knowledge-base", linkLabel: "Open Knowledge Base" },
      { title: "Active regulatory sources", description: "The regulatory workspace manages active sources and manual source content used by compliance operations.", icon: FileSearch, href: "/auth?next=/dashboard/regulatory?tab=sources", linkLabel: "Manage active sources" },
      { title: "Source references", description: "The assistant is designed to surface the supporting source context so reviewers can verify the answer.", icon: Quote, href: "/docs", linkLabel: "Read the guide" },
      { title: "Conversation history", description: "Users can retain and revisit regulatory conversations within the organization workspace.", icon: History, href: "/auth?next=/dashboard/regulatory-chat", linkLabel: "View conversations" },
      { title: "Human-controlled decisions", description: "Ask Regulatory supports research and triage; approval and legal responsibility remain with the user's compliance team.", icon: ShieldCheck, href: "/compliance", linkLabel: "Review compliance coverage" },
    ]}
    steps={[
      { title: "Maintain sources", description: "Add organization policies to the Knowledge Base and manage the active regulatory sources relevant to your territories." },
      { title: "Ask a question", description: "Use the dedicated Ask Regulatory workspace to research a policy, rule or review issue in natural language." },
      { title: "Verify and decide", description: "Review the source context, apply internal judgement and record the resulting decision in the operational workflow." },
    ]}
    primaryCta={{ label: "Open Ask Regulatory", href: "/auth?next=/dashboard/regulatory-chat" }}
    secondaryCta={{ label: "Read the documentation", href: "/docs" }}
  />
);

export default AskRegulatory;
