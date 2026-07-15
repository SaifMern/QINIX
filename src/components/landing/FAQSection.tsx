import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "Does this guarantee my ads are compliant?",
    a: "No. QINIX is a review and decision-support tool, it surfaces likely issues, scores variants against your Knowledge Base, and gives your team faster, better-documented reviews. Final approval and legal responsibility always sit with your compliance officer.",
  },
  {
    q: "What if there's a bug in the AI scoring?",
    a: "Your compliance manager still approves every ad before it ships. The AI never auto-publishes. Every score, citation, and reviewer decision is logged, so a missed flag is caught at the human review step, not after the ad goes live.",
  },
  {
    q: "Where does my data go? Is it secure?",
    a: "Encrypted in transit (TLS 1.2+), encrypted at rest (AES-256), and isolated per organization with row-level security. We process data in EU regions, never train models on your content, and provide a DPA on request.",
  },
  {
    q: "Which jurisdictions do you support?",
    a: "11+ jurisdictions out of the box including UK (UKGC), Malta (MGA), Ontario (AGCO), Germany, Sweden, Denmark, Spain, Italy, and Brazil. You can add custom rules for any market via your Knowledge Base.",
  },
  {
    q: "How long does setup take?",
    a: "Most teams are reviewing real ads within a day. We import your existing policies into the Knowledge Base, configure your territories, and walk your team through the review queue.",
  },
];

const FAQSection = () => {
  return (
    <section id="faq" className="py-24 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-block text-accent font-semibold mb-4 uppercase tracking-wider text-sm"
          >
            FAQ
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="font-display text-3xl sm:text-4xl font-bold text-foreground"
          >
            Questions compliance teams ask first
          </motion.h2>
        </div>

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem key={f.q} value={`item-${i}`}>
                <AccordionTrigger className="text-left font-semibold text-foreground">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
