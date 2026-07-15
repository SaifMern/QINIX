import { useState } from "react";
import { z } from "zod";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { HelpCircle, Search, Loader2, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const supportFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  company: z.string().trim().min(1, "Company is required").max(200),
  message: z.string().trim().min(1, "Please describe your issue").max(2000),
});

const faqs = [
  {
    question: "How do I get started with QINIX?",
    answer: "Book a demo and we'll walk you through setup: connect your territories, import your policies into the Knowledge Base, and run your first ad through the review workflow.",
  },
  {
    question: "Can I import data from other tools?",
    answer: "Yes. QINIX supports importing policies and historical review data from common formats like Excel and PDF. Contact our support team for assistance with migration.",
  },
  {
    question: "How does the AI assistant work?",
    answer: "Ask Regulatory answers questions in natural language using your Knowledge Base and active regulatory sources. It cites the exact policies it pulled from, so your reviewers always know where the answer came from. Final decisions stay with your team.",
  },
  {
    question: "Does QINIX guarantee my ads are compliant?",
    answer: "No. QINIX is a review and decision-support tool. It surfaces likely issues and documents your team's decisions. Final approval and legal responsibility always sit with your compliance officer.",
  },
  {
    question: "How does QINIX handle security?",
    answer: "QINIX follows GDPR-aligned data handling practices. Data is encrypted in transit and at rest and isolated per organization with row-level security. A DPA is available on request.",
  },
];

const HelpCenter = () => {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({ name: "", email: "", company: "", message: "" });

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    const result = supportFormSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setLoading(true);
    try {
      const { error: insertError } = await supabase.from("enterprise_inquiries").insert({
        name: result.data.name,
        email: result.data.email,
        company: result.data.company,
        message: result.data.message,
      });
      if (insertError) throw insertError;
      setSubmitted(true);
      toast({ title: "Message sent!", description: "Our team will get back to you within 24 hours." });
    } catch {
      toast({ title: "Submission failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Help Center – QINIX Compliance Review Workflow Support"
        description="Get help with QINIX's compliance review workflow tool for iGaming marketing. FAQs on getting started, the review queue, the Knowledge Base, and contacting support."
        canonical="/help"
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
              <HelpCircle className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Help Center</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              How Can We <span className="text-accent">Help?</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              Find answers to common questions or get in touch with our support team.
            </p>

            {/* Search */}
            <div className="relative max-w-xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search for help..."
                className="pl-12 h-14 text-lg"
              />
            </div>
          </motion.div>

          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="max-w-lg mx-auto mb-16"
          >
            <h2 className="font-display text-2xl font-bold text-foreground mb-6 text-center">
              Contact Support
            </h2>
            {submitted ? (
              <div className="text-center py-12">
                <div className="mx-auto w-14 h-14 rounded-full bg-success/20 flex items-center justify-center mb-4">
                  <CheckCircle className="w-7 h-7 text-success" />
                </div>
                <h3 className="font-display text-xl font-bold text-foreground mb-2">Message Sent!</h3>
                <p className="text-muted-foreground">We'll get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" value={formData.name} onChange={(e) => handleInputChange("name", e.target.value)} placeholder="Jane Smith" className={errors.name ? "border-destructive" : ""} maxLength={100} />
                  {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={formData.email} onChange={(e) => handleInputChange("email", e.target.value)} placeholder="jane@company.com" className={errors.email ? "border-destructive" : ""} maxLength={255} />
                  {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" value={formData.company} onChange={(e) => handleInputChange("company", e.target.value)} placeholder="Acme Ltd" className={errors.company ? "border-destructive" : ""} maxLength={200} />
                  {errors.company && <p className="text-sm text-destructive">{errors.company}</p>}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="message">How can we help?</Label>
                  <Textarea id="message" value={formData.message} onChange={(e) => handleInputChange("message", e.target.value)} placeholder="Describe your issue or question…" rows={4} maxLength={2000} className={errors.message ? "border-destructive" : ""} />
                  <p className="text-xs text-muted-foreground text-right">{formData.message.length}/2000</p>
                  {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={loading}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send Message"}
                </Button>
              </form>
            )}
          </motion.div>

          {/* FAQs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="max-w-2xl mx-auto"
          >
            <h2 className="font-display text-2xl font-bold text-foreground mb-6 text-center">
              Frequently Asked Questions
            </h2>
            <Accordion type="single" collapsible className="space-y-4">
              {faqs.map((faq, index) => (
                <AccordionItem
                  key={index}
                  value={`faq-${index}`}
                  className="border border-border rounded-xl px-6 data-[state=open]:border-accent/30"
                >
                  <AccordionTrigger className="text-left font-medium hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default HelpCenter;
