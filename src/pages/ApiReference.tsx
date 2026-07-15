import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { Code, ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const ApiReference = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="API Access – QINIX Compliance Review Workflow Tool"
        description="A public REST API for QINIX's review workflow, drafting, and Knowledge Base queries is on the roadmap. Get in touch to discuss programmatic access for your iGaming stack."
        canonical="/api"
      />
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-12"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-6">
              <Code className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">API Access</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              Programmatic access <span className="text-accent">on the roadmap</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              Today, QINIX is used through the web dashboard and platform
              connections in the Ad Destinations Hub. A public REST API for
              the review workflow, drafting, and Knowledge Base queries is on
              our roadmap.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="max-w-3xl mx-auto p-6 rounded-xl bg-card border border-border mb-10"
          >
            <h2 className="font-display text-xl font-semibold text-foreground mb-3 flex items-center gap-2">
              <Clock className="w-5 h-5 text-accent" />
              What we're planning
            </h2>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>Draft ad copy for Google, Meta, X and email programmatically</li>
              <li>Score ad content against your Knowledge Base by territory for triage</li>
              <li>Push approved ads to the Ad Destinations Hub for deployment</li>
              <li>Subscribe to regulatory change events from monitored sources</li>
              <li>Read-only audit log access for SIEM and BI tools</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="max-w-xl mx-auto p-8 rounded-xl bg-secondary/50 border border-border text-center"
          >
            <h3 className="font-display text-xl font-semibold text-foreground mb-2">
              Interested in early access?
            </h3>
            <p className="text-muted-foreground mb-4">
              If you have a concrete use case for a programmatic interface,
              tell us about it and we'll prioritize accordingly.
            </p>
            <Button variant="accent" asChild>
              <Link to="/contact">
                Request API access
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

export default ApiReference;
