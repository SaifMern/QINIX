import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { Shield, CheckCircle2, ArrowRight, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const regulators = [
  {
    name: "UKGC (UK Gambling Commission)",
    description:
      "Full compliance with LCCP, CAP/BCAP advertising codes, and the Industry Code for Socially Responsible Gambling Advertising.",
    territory: "United Kingdom",
    checks: 24,
    status: "Active",
  },
  {
    name: "MGA (Malta Gaming Authority)",
    description:
      "Adherence to MGA Player Protection Directive and advertising guidelines for B2C and B2B licensees.",
    territory: "Malta",
    checks: 18,
    status: "Active",
  },
  {
    name: "AGCO (Ontario)",
    description:
      "Compliance with AGCO's Internet Gaming Operator Standards including advertising and marketing rules for the Ontario regulated market.",
    territory: "Ontario, Canada",
    checks: 15,
    status: "Active",
  },
  {
    name: "Spelinspektionen (Sweden)",
    description:
      "Conformity with Sweden's Gambling Act advertising restrictions including bonus offer limitations and responsible gambling requirements.",
    territory: "Sweden",
    checks: 16,
    status: "Active",
  },
  {
    name: "SIGAP (Brazil)",
    description:
      "Alignment with Brazil's new iGaming regulatory framework and SIGAP advertising requirements for sports betting and casino operators.",
    territory: "Brazil",
    checks: 14,
    status: "Active",
  },
  {
    name: "Gibraltar Gambling Commissioner",
    description:
      "Compliance with Gibraltar's gambling advertising code of practice, including social media and digital advertising rules.",
    territory: "Gibraltar",
    checks: 12,
    status: "Active",
  },
  {
    name: "Isle of Man GSC",
    description:
      "Adherence to the Isle of Man Gambling Supervision Commission advertising and marketing standards.",
    territory: "Isle of Man",
    checks: 11,
    status: "Active",
  },
  {
    name: "Spillemyndigheden (Denmark)",
    description:
      "Conformity with Denmark's gambling advertising regulations including mandatory responsible gambling messaging and bonus restrictions.",
    territory: "Denmark",
    checks: 13,
    status: "Active",
  },
  {
    name: "ADM (Italy)",
    description:
      "Compliance with Italy's Dignity Decree advertising restrictions for gambling services including the ban on direct gambling advertising.",
    territory: "Italy",
    checks: 10,
    status: "Active",
  },
];

const platformCompliance = [
  {
    platform: "Google Ads",
    description:
      "Pre-approval requirements, geo-targeting enforcement, and character-limit-aware compliance for Responsive Search Ads.",
  },
  {
    platform: "Meta (Facebook & Instagram)",
    description:
      "Territory-specific ad policies, audience targeting restrictions, and mandatory disclaimer placement for feed ads.",
  },
  {
    platform: "X (Twitter)",
    description:
      "Gambling advertising policy compliance including mandatory responsible gambling references within character limits.",
  },
  {
    platform: "Email Marketing",
    description:
      "CAN-SPAM, GDPR, and territory-specific opt-in considerations for promotional iGaming emails, with footer disclaimer references surfaced for the reviewer.",
  },
];

const Compliance = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="iGaming Compliance Review Workflow Optimization Tool | QINIX"
        description="QINIX is the compliance review workflow optimization tool for iGaming marketing. Streamline ad approvals across UKGC, MGA, AGCO, Spelinspektionen and 8+ jurisdictions. Your team decides; QINIX documents every step."
        canonical="/compliance"
      />
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-6">
              <Shield className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">
                Compliance Review Workflow Optimization
              </span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              The compliance review workflow optimization tool for{" "}
              <span className="text-accent">iGaming marketing</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              QINIX organises your ad review workflow around the territories
              you advertise in. Reviewers see the relevant Knowledge Base
              policies, regulator references, and prior decisions side-by-side,
              so every approval is faster, more consistent, and fully
              documented. Your team makes the calls, QINIX documents every
              step.
            </p>
          </motion.div>

          {/* Regulators Grid */}
          <div className="mb-20">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="font-display text-2xl font-bold text-foreground text-center mb-2"
            >
              Supported iGaming Regulators
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-muted-foreground text-center mb-10 max-w-2xl mx-auto"
            >
              Each territory ships with a starting checklist of considerations
              your reviewers can run through, derived from the regulator's
              published advertising standards and codes of practice.
            </motion.p>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {regulators.map((reg, index) => (
                <motion.div
                  key={reg.name}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + index * 0.05 }}
                  className="p-6 rounded-xl bg-card border border-border hover:border-accent/30 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {reg.name}
                    </h3>
                    <Badge
                      variant="outline"
                      className="bg-success/10 text-success border-success/30 text-xs"
                    >
                      {reg.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {reg.description}
                  </p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Globe className="w-4 h-4 text-accent" />
                      {reg.territory}
                    </span>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-success" />
                      {reg.checks} checks
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Platform Compliance */}
          <div className="mb-20">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="font-display text-2xl font-bold text-foreground text-center mb-2"
            >
              Ad Platform Compliance
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-muted-foreground text-center mb-10 max-w-2xl mx-auto"
            >
              Beyond regulator considerations, QINIX surfaces each ad
              platform's gambling-specific policies so reviewers can check them
              in one place.
            </motion.p>

            <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {platformCompliance.map((platform, index) => (
                <motion.div
                  key={platform.platform}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + index * 0.08 }}
                  className="p-6 rounded-xl bg-card border border-border"
                >
                  <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                    {platform.platform}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {platform.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* How Scoring Works */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="max-w-3xl mx-auto p-8 rounded-xl bg-secondary/50 border border-border"
          >
            <h2 className="font-display text-xl font-semibold text-foreground mb-4 text-center">
              How the Review Workflow Works
            </h2>
            <div className="space-y-4 text-sm text-muted-foreground">
              <p>
                Every ad submitted to QINIX is checked against a
                deterministic list of territory-specific and platform-specific
                considerations from your Knowledge Base. The score is a quick
                indicator of how many considerations the draft addresses, it is
                a triage signal, not a verdict.
              </p>
              <ul className="space-y-2 pl-4">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-foreground">90–100%</strong>, low
                    triage risk. Suggested for fast-track human review.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-foreground">40–89%</strong>, medium
                    triage risk. Reviewer should look at flagged items before
                    approving.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-foreground">Below 40%</strong>,
                    automatically rejected and sent back to the marketer to
                    revise before it reaches the review queue.
                  </span>
                </li>
              </ul>
              <p className="text-xs text-muted-foreground/70 italic">
                Scores indicate how a draft performs against the considerations
                you've configured. They are decision-support only, not legal
                advice. Final approval and legal responsibility always sit with
                your compliance officer.
              </p>
            </div>
          </motion.div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="text-center mt-16"
          >
            <Button variant="accent" size="lg" asChild>
              <a href="/contact">
                Book a workflow walkthrough
                <ArrowRight className="w-4 h-4 ml-2" />
              </a>
            </Button>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Compliance;
