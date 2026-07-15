import { motion } from "framer-motion";
import { Quote } from "lucide-react";

const quotes = [
  {
    quote: "This saves us hours every week. Reviews that used to eat half my Monday now take a coffee break.",
    name: "Compliance Manager",
    company: "Licensed iGaming Operator",
  },
  {
    quote: "We finally have proof of our process. Every approval is logged, every change tracked, exactly what auditors ask for.",
    name: "Marketing Operations Manager",
    company: "Multi-Jurisdiction Casino Brand",
  },
];

const SocialProofSection = () => {
  return (
    <section id="social-proof" className="py-24 bg-muted/30 border-y border-border">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-block text-accent font-semibold mb-4 uppercase tracking-wider text-sm"
          >
            What Teams Say
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="font-display text-3xl sm:text-4xl font-bold text-foreground"
          >
            Trusted by compliance and marketing leads
          </motion.h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {quotes.map((q, i) => (
            <motion.figure
              key={q.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-8 rounded-xl bg-card border border-border relative"
            >
              <Quote className="w-8 h-8 text-accent/40 mb-4" />
              <blockquote className="text-lg text-foreground leading-relaxed mb-6">
                "{q.quote}"
              </blockquote>
              <figcaption>
                <p className="font-semibold text-foreground">{q.name}</p>
                <p className="text-sm text-muted-foreground">{q.company}</p>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SocialProofSection;
