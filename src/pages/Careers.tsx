import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { Briefcase, Mail, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const Careers = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Careers – Build iGaming Compliance Software at QINIX"
        description="QINIX is a focused team building the compliance review workflow optimization tool for iGaming marketing. We're not actively hiring, but always glad to talk to people who care about regulated AdTech."
        canonical="/careers"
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
              <Briefcase className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Careers</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              Build the future of <span className="text-accent">iGaming ad approvals</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              QINIX is a small, remote-first team building the compliance
              review workflow optimization tool for iGaming marketing. We help
              operators, affiliates and agencies streamline ad approvals and
              stay audit-ready across UKGC, MGA, AGCO and other regulated
              markets — your team makes the calls, QINIX documents every step.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="max-w-3xl mx-auto p-8 rounded-xl bg-card border border-border mb-10"
          >
            <h2 className="font-display text-2xl font-semibold text-foreground mb-3">
              No open roles right now
            </h2>
            <p className="text-muted-foreground mb-4">
              We're not actively hiring at the moment. We'd still love to hear
              from you if you have deep experience in any of the following:
            </p>
            <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
              <li>iGaming marketing or affiliate operations</li>
              <li>Gambling regulation and ad code interpretation (UKGC, MGA, AGCO, Spelinspektionen, ADM, SIGAP)</li>
              <li>Applied AI for compliance, content generation or document understanding</li>
              <li>Full-stack engineering on TypeScript, React and Postgres</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="max-w-xl mx-auto p-8 rounded-xl bg-secondary/50 border border-border text-center"
          >
            <Mail className="w-8 h-8 text-accent mx-auto mb-3" />
            <h3 className="font-display text-xl font-semibold text-foreground mb-2">
              Introduce yourself
            </h3>
            <p className="text-muted-foreground mb-4">
              Send us a short note about what you've built and what you'd
              like to work on next. We read every message.
            </p>
            <Button variant="accent" asChild>
              <Link to="/contact">
                Get in touch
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

export default Careers;
