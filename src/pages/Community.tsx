import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { Users, BookOpen, MessagesSquare, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const channels = [
  {
    icon: BookOpen,
    title: "iGaming Ad Review Blog",
    description:
      "Long-form guides on UKGC, MGA, AGCO and Spelinspektionen rules, ad review workflow patterns, and audit-ready documentation practices.",
    cta: "Read the blog",
    to: "/blog",
  },
  {
    icon: MessagesSquare,
    title: "Ask Regulatory (in-product)",
    description:
      "Logged-in customers ask questions in natural language and get answers grounded in their Knowledge Base and active regulatory sources — to support reviewer decisions, not replace them.",
    cta: "Open the platform",
    to: "/auth?mode=signup",
  },
  {
    icon: Users,
    title: "Talk to the team",
    description:
      "Share feature ideas, request a jurisdiction, or get help from the people building QINIX. We reply to every message.",
    cta: "Contact us",
    to: "/contact",
  },
];

const Community = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Community & Resources – QINIX iGaming Ad Review"
        description="Resources, guides and ways to talk to the QINIX team about streamlining iGaming ad review workflows across UKGC, MGA, AGCO and other regulated markets."
        canonical="/community"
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
              <Users className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Community</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              Resources for <span className="text-accent">iGaming review teams</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              We're a focused team building QINIX — the compliance review
              workflow optimization tool for iGaming marketing. Here's how
              compliance officers, marketers and operators can learn, get
              answers and shape what we build next.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {channels.map((c, i) => (
              <motion.div
                key={c.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.1 }}
                className="p-6 rounded-xl bg-card border border-border hover:border-accent/30 hover:shadow-lg transition-all flex flex-col"
              >
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
                  <c.icon className="w-6 h-6 text-accent" />
                </div>
                <h2 className="font-display text-lg font-semibold text-foreground mb-2">
                  {c.title}
                </h2>
                <p className="text-sm text-muted-foreground mb-6 flex-1">
                  {c.description}
                </p>
                <Button variant="outline" asChild>
                  <Link to={c.to}>
                    {c.cta}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Community;
