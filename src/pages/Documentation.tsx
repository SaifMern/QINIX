import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { Book, Search, Rocket, Globe, Megaphone, ClipboardCheck, Shield, BarChart3, UserPlus, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useState } from "react";


const platformGuides = [
  {
    icon: Rocket,
    title: "Getting Started with QINIX",
    description: "Set up your account and organization in minutes.",
    steps: [
      { title: "Create your account", detail: "Sign up with your business email. You'll receive a verification link, click it to activate your account." },
      { title: "Set up your organization", detail: "After logging in, you'll be prompted to create your organization. Enter your company name and select your organization type (Operator, Affiliate, or Agency)." },
      { title: "Add your territories", detail: "Navigate to Settings → Territories and add the jurisdictions you operate in (e.g., UK, Malta, Ontario). This determines which compliance rules apply to your content." },
      { title: "Invite your team", detail: "Go to the Team page and invite colleagues by email. Assign roles like Admin, Compliance Officer, or Viewer to control access levels." },
    ],
  },
  {
    icon: Globe,
    title: "Adding Regulatory Sources",
    description: "Monitor regulatory bodies for compliance updates automatically.",
    steps: [
      { title: "Navigate to Regulatory Dashboard", detail: "From the sidebar, click 'Regulatory' to access the monitoring dashboard." },
      { title: "Click 'Add Source'", detail: "Use the Add Source button to open the source creation dialog. Enter the name of the regulatory body (e.g., 'UK Gambling Commission')." },
      { title: "Enter the source URL", detail: "Paste the URL of the regulatory page you want to monitor. Click 'Check' to verify the URL is accessible before adding." },
      { title: "Select territory & frequency", detail: "Choose the territory this source belongs to and set the monitoring frequency, daily, weekly, or monthly. Enable the source to start monitoring immediately." },
      { title: "Review detected changes", detail: "When changes are detected, they appear in your Review Queue with AI-generated summaries highlighting what changed and potential compliance impact." },
    ],
  },
  {
    icon: Megaphone,
    title: "Using the Ad Generator",
    description: "Draft ad copy and submit it to your team's review workflow.",
    steps: [
      { title: "Open the Ad Generator", detail: "Navigate to 'Ad Generator' from the sidebar. This is where you draft marketing copy to send into the review workflow." },
      { title: "Select your target territory", detail: "Choose the territory where the ad will run. This determines which Knowledge Base policies and considerations are surfaced during drafting and review." },
      { title: "Choose the ad format", detail: "Select from Google RSA, Meta (Facebook/Instagram), X (Twitter), or Promo Email formats. Each format has specific character limits and structure requirements." },
      { title: "Describe your product/offer", detail: "Enter a detailed product description. Think of this as a creative brief, include key selling points, offers, and any specific messaging you want. The more detail, the better the output." },
      { title: "Set campaign goal & creativity", detail: "Choose your campaign goal (Awareness, Engagement, or Conversion) and adjust the creativity slider. Lower creativity stays closer to your brief; higher creativity explores more variations." },
      { title: "Generate & review variants", detail: "Click Generate to create multiple ad variants. Each variant gets a triage score (0-100) showing how well it addresses the considerations in your Knowledge Base. The score is decision-support, your reviewer makes the call." },
      { title: "Send to Review Queue", detail: "Once satisfied, submit the best variant to the Review Queue for team approval before publishing." },
    ],
  },
  {
    icon: ClipboardCheck,
    title: "Working with the Review Queue",
    description: "Manage the compliance review workflow for all content.",
    steps: [
      { title: "Access the Review Queue", detail: "Click 'Review Queue' in the sidebar. Here you'll see all items pending compliance review, ad copy, regulatory updates, and policy changes." },
      { title: "Filter and prioritize", detail: "Use filters to sort by status (Pending, In Review, Approved, Rejected), risk level, territory, or content type. High-risk items are flagged for priority attention." },
      { title: "Review an item", detail: "Click on any item to open the review drawer. You'll see the full content, compliance analysis, AI-generated insights, and any attached context." },
      { title: "Add comments & decide", detail: "Leave review comments for your team, then approve or reject the item. Rejected items include feedback so the creator can revise and resubmit." },
      { title: "Track in Audit Log", detail: "All review decisions are automatically logged in the Audit Log for regulatory record-keeping and accountability." },
    ],
  },
  {
    icon: Shield,
    title: "Managing the Knowledge Base",
    description: "Build your compliance rulebook that powers AI-driven checks.",
    steps: [
      { title: "Navigate to Knowledge Base", detail: "From the sidebar, click 'Knowledge Base' to access your organization's compliance policies and rules." },
      { title: "Add a new policy", detail: "Click 'Add Policy' and enter a title, the policy content, and select the territory and channel it applies to. You can also set an effective date." },
      { title: "Organize by territory & channel", detail: "Policies are automatically categorized by territory and marketing channel. This ensures the right rules are applied when generating ad copy for specific markets." },
      { title: "Keep policies up to date", detail: "When regulations change (detected via your Regulatory Sources), update the relevant Knowledge Base policies. Version history is maintained automatically." },
      { title: "Ask the conversational AI assistant", detail: "Use the in-app Knowledge Base chat to ask compliance questions in natural language. The assistant retrieves grounded answers from your policies and regulatory sources, with citations to the exact documents used." },
    ],
  },
  {
    icon: BarChart3,
    title: "Compliance Analytics & Reporting",
    description: "Track your organization's compliance health at a glance.",
    steps: [
      { title: "View the Overview dashboard", detail: "The Overview page shows key metrics: items reviewed, approval rates, pending reviews, and territory risk scores, all in real time." },
      { title: "Explore Compliance Analytics", detail: "Navigate to 'Compliance Analytics' for deeper insights including trends over time, team performance, and territory-specific compliance rates." },
      { title: "Monitor usage", detail: "Track your AI generation usage, monitored pages, and team seats against your plan limits on the Billing page." },
      { title: "Export audit data", detail: "Use the Audit Log to filter and review all actions taken on the platform. This data supports regulatory audits and internal compliance reviews." },
    ],
  },
  {
    icon: UserPlus,
    title: "Team & Role Management",
    description: "Control access and permissions across your organization.",
    steps: [
      { title: "Invite team members", detail: "Go to Team → Invite Member. Enter their email and assign a role: Admin (full access), Compliance Officer (review & approve), or Viewer (read-only)." },
      { title: "Create teams", detail: "Organize members into teams (e.g., 'UK Compliance', 'Creative Team') for better task assignment and collaboration." },
      { title: "Assign reviews", detail: "When submitting content for review, assign it to a specific team member or let it go to the general queue." },
      { title: "Manage security settings", detail: "Admins can enforce 2FA, set session timeouts, and configure notification preferences from Settings → Security." },
    ],
  },
  {
    icon: Eye,
    title: "Social Media Deployment",
    description: "Deploy approved ads directly to your connected platforms.",
    steps: [
      { title: "Connect your platforms", detail: "Navigate to 'Social Media' and connect your advertising accounts (Google Ads, Meta Business, X Ads) using the platform connection dialog." },
      { title: "Browse approved ads", detail: "Only ads that have passed the Review Queue with 'Approved' status appear in the deployment section." },
      { title: "Deploy to platforms", detail: "Select an approved ad, choose the target platform, and deploy directly from QINIX. The ad content is formatted automatically for the selected platform." },
      { title: "Track deployment history", detail: "View a complete history of all deployed ads, including timestamps, platforms, and the team member who initiated the deployment." },
    ],
  },
];

const Documentation = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredGuides = platformGuides.filter((guide) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      guide.title.toLowerCase().includes(q) ||
      guide.description.toLowerCase().includes(q) ||
      guide.steps.some(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.detail.toLowerCase().includes(q)
      )
    );
  });

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Platform Guide – QINIX Compliance Review Workflow Documentation"
        description="Step-by-step guides for QINIX: setting up territories, drafting ad copy for Google/Meta/X, managing the Knowledge Base, regulatory monitoring and the Review Queue."
        canonical="/docs"
      />
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-12"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-6">
              <Book className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Guide</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              How Can We <span className="text-accent">Help?</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Explore our step-by-step guides to get the most out of QINIX.
            </p>

            {/* Search */}
            <div className="relative max-w-xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search guides..."
                className="pl-12 h-14 text-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </motion.div>


          {/* How to Use the Platform */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="max-w-4xl mx-auto"
          >
            <div className="text-center mb-10">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
                How to Use the <span className="text-accent">Platform</span>
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Step-by-step guides for every core feature, from setup to deployment.
              </p>
            </div>

            <div className="space-y-4">
              {filteredGuides.map((guide, index) => (
                <motion.div
                  key={guide.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + index * 0.05 }}
                >
                  <Accordion type="single" collapsible>
                    <AccordionItem
                      value={guide.title}
                      className="rounded-xl border border-border bg-card px-6 overflow-hidden"
                    >
                      <AccordionTrigger className="hover:no-underline py-5 gap-4">
                        <div className="flex items-center gap-4 text-left">
                          <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
                            <guide.icon className="w-5 h-5 text-accent" />
                          </div>
                          <div>
                            <p className="font-display font-semibold text-foreground">
                              {guide.title}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {guide.description}
                            </p>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <ol className="space-y-4 pl-14 pb-2">
                          {guide.steps.map((step, stepIndex) => (
                            <li key={step.title} className="relative">
                              <div className="flex gap-3">
                                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-accent/10 text-accent text-sm font-bold flex items-center justify-center">
                                  {stepIndex + 1}
                                </span>
                                <div>
                                  <p className="font-medium text-foreground mb-1">
                                    {step.title}
                                  </p>
                                  <p className="text-sm text-muted-foreground leading-relaxed">
                                    {step.detail}
                                  </p>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </motion.div>
              ))}

              {filteredGuides.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  No guides match your search. Try a different keyword.
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Documentation;
