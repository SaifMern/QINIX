import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import {
  Globe,
  Facebook,
  Twitter,
  Mail,
  ShieldCheck,
  Database,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

const integrations = [
  {
    name: "Google Ads",
    description:
      "Draft Responsive Search Ads that respect headline and description character limits, then deploy approved variants to your connected Google Ads account once your team has signed off.",
    icon: Globe,
    category: "Ad platform",
    status: "Live",
  },
  {
    name: "Meta (Facebook & Instagram)",
    description:
      "Draft Meta feed ads with disclaimer placement and territory-specific considerations surfaced for review, then deploy approved variants from the Ad Destinations Hub.",
    icon: Facebook,
    category: "Ad platform",
    status: "Live",
  },
  {
    name: "X (Twitter)",
    description:
      "Compose X posts that fit character limits while keeping required responsible gambling references intact, ready for reviewer sign-off.",
    icon: Twitter,
    category: "Ad platform",
    status: "Live",
  },
  {
    name: "Promotional email",
    description:
      "Draft promo email copy with footer disclaimers, opt-out language and territory-specific responsible gambling references for your reviewers to approve.",
    icon: Mail,
    category: "Channel",
    status: "Live",
  },
  {
    name: "Regulatory source monitoring",
    description:
      "Track UKGC, MGA, AGCO, Spelinspektionen and other regulator pages with SHA-256 change detection and an authenticated-source fallback engine.",
    icon: ShieldCheck,
    category: "Compliance",
    status: "Live",
  },
  {
    name: "Knowledge Base policies",
    description:
      "Upload and manage your organization's policy documents. Policies are scoped by territory and channel and ground every drafting and review action in QINIX.",
    icon: Database,
    category: "Compliance",
    status: "Live",
  },
];

const Integrations = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Integrations – Google Ads, Meta, X | QINIX"
        description="QINIX connects to Google Ads, Meta, X and email channels for approved ad deployment, plus monitoring of UKGC, MGA, AGCO and other regulator sources."
        canonical="/integrations"
      />
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-6">
              <Globe className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Integrations</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              Connect QINIX to your{" "}
              <span className="text-accent">ad stack & regulators</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              QINIX slots into the channels your marketing team already uses
              and the regulator sources your compliance team already monitors,
              so the review workflow runs where the work happens.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {integrations.map((integration, index) => (
              <motion.div
                key={integration.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                className="group p-6 rounded-xl bg-card border border-border hover:border-accent/30 hover:shadow-lg transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center flex-shrink-0 group-hover:bg-accent/20 transition-colors">
                    <integration.icon className="w-6 h-6 text-accent" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        {integration.category}
                      </span>
                      <Badge
                        variant="outline"
                        className="bg-success/10 text-success border-success/30 text-xs"
                      >
                        {integration.status}
                      </Badge>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-foreground mt-1">
                      {integration.name}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-2">
                      {integration.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-center mt-16"
          >
            <p className="text-muted-foreground mb-4">
              Need a specific platform or regulator source? Tell us.
            </p>
            <Button variant="accent" asChild>
              <Link to="/contact">
                Request an integration
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Integrations;
