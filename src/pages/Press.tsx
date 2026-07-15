import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { Newspaper, ArrowRight, Mail, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const factSheet = [
  { label: "Product", value: "QINIX – compliance review workflow optimization tool for iGaming marketing" },
  { label: "Categories", value: "Marketing operations, GRC tooling, AdTech, GenAI for marketing" },
  { label: "Audience", value: "iGaming operators, affiliates and agencies" },
  { label: "Jurisdictions", value: "UKGC, MGA, AGCO, Spelinspektionen, Spillemyndigheden, ADM, Gibraltar GC, Isle of Man GSC, SIGAP and more" },
  { label: "Ad surfaces", value: "Google Ads (RSA), Meta (Facebook/Instagram), X, promotional email" },
  { label: "Headquarters", value: "Remote-first, Europe" },
];

const Press = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Press & Media – QINIX Compliance Review Workflow Tool"
        description="Press resources for QINIX, the compliance review workflow optimization tool for iGaming marketing. Fact sheet, product overview, jurisdictions covered, and media contact."
        canonical="/press"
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
              <Newspaper className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Press & Media</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              QINIX <span className="text-accent">in the press</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              Resources for journalists, analysts and partners covering iGaming
              advertising compliance, regulatory technology and AI for
              marketing.
            </p>
          </motion.div>

          {/* About */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="max-w-3xl mx-auto mb-12 p-6 rounded-xl bg-card border border-border"
          >
            <h2 className="font-display text-2xl font-semibold text-foreground mb-3">
              About QINIX
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              QINIX is a compliance review workflow optimization tool built
              for iGaming marketing teams. It helps teams streamline ad
              approvals, stay audit-ready, and save 70+ hours a month by
              centralising drafting, reviewer comments, decisions and policy
              citations in one place. Marketing teams draft, compliance
              reviewers decide, and QINIX documents every step, from
              Knowledge Base policies and regulator references through to the
              final approved ad ready for Google, Meta or X.
            </p>
          </motion.section>

          {/* Fact sheet */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-3xl mx-auto mb-12"
          >
            <h2 className="font-display text-2xl font-semibold text-foreground mb-4">
              Fact sheet
            </h2>
            <div className="rounded-xl bg-card border border-border divide-y divide-border">
              {factSheet.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-2 sm:gap-6 p-4"
                >
                  <span className="text-sm font-medium text-foreground">
                    {row.label}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </motion.section>

          {/* Brand assets */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="max-w-3xl mx-auto mb-12 p-6 rounded-xl bg-card border border-border"
          >
            <h2 className="font-display text-2xl font-semibold text-foreground mb-3">
              Brand assets
            </h2>
            <p className="text-muted-foreground mb-4">
              Download the QINIX wordmark and logo for editorial use.
              Please do not alter the artwork or place it on backgrounds that
              reduce contrast.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" asChild>
                <a href="/brand/qinix-logo-horizontal.png" download>
                  <Download className="w-4 h-4 mr-2" />
                  Wordmark (PNG)
                </a>
              </Button>
              <Button variant="outline" asChild>
                <a href="/brand/qinix-app-icon.png" download>
                  <Download className="w-4 h-4 mr-2" />
                  App icon (PNG)
                </a>
              </Button>
            </div>
          </motion.section>

          {/* Media contact */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="max-w-xl mx-auto p-8 rounded-xl bg-secondary/50 border border-border text-center"
          >
            <Mail className="w-8 h-8 text-accent mx-auto mb-3" />
            <h3 className="font-display text-xl font-semibold text-foreground mb-2">
              Media inquiries
            </h3>
            <p className="text-muted-foreground mb-4">
              For interviews, product briefings or commentary on iGaming
              advertising regulation, get in touch through our contact form
              and we'll route you to the right person.
            </p>
            <Button variant="accent" asChild>
              <Link to="/contact">
                Contact the team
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

export default Press;
