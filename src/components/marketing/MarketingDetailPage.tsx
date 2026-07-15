import type { LucideIcon } from "lucide-react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";

export interface MarketingFeature {
  title: string;
  description: string;
  icon: LucideIcon;
  href?: string;
  linkLabel?: string;
}

export interface MarketingStep {
  title: string;
  description: string;
}

interface MarketingDetailPageProps {
  canonical: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  title: string;
  highlightedText?: string;
  description: string;
  features: MarketingFeature[];
  steps?: MarketingStep[];
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  note?: string;
}

const MarketingDetailPage = ({
  canonical,
  seoTitle,
  seoDescription,
  eyebrow,
  title,
  highlightedText,
  description,
  features,
  steps,
  primaryCta = { label: "Request a demo", href: "/contact" },
  secondaryCta = { label: "Read the documentation", href: "/docs" },
  note,
}: MarketingDetailPageProps) => {
  return (
    <div className="min-h-screen bg-background">
      <SEO title={seoTitle} description={seoDescription} canonical={canonical} />
      <Navbar />

      <main className="pt-24">
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-secondary/60 to-background py-16 sm:py-24">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,hsl(var(--accent)/0.12),transparent_36%)]" />
          <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-4xl"
            >
              <span className="inline-flex rounded-full border border-accent/25 bg-accent/10 px-4 py-2 text-sm font-semibold text-accent">
                {eyebrow}
              </span>
              <h1 className="mt-6 max-w-4xl font-display text-4xl font-bold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                {title}{" "}
                {highlightedText ? <span className="text-accent">{highlightedText}</span> : null}
              </h1>
              <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">
                {description}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Button variant="accent" size="lg" asChild>
                  <Link to={primaryCta.href}>
                    {primaryCta.label}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link to={secondaryCta.href}>{secondaryCta.label}</Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="py-16 sm:py-24">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {features.map((feature, index) => (
                <motion.article
                  key={feature.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: Math.min(index * 0.05, 0.25) }}
                  className="group rounded-2xl border border-border bg-card p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-accent/30 hover:shadow-lg"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent">
                    <feature.icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-5 font-display text-xl font-semibold text-foreground">
                    {feature.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                  {feature.href ? (
                    <Link
                      to={feature.href}
                      className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent transition-colors hover:text-accent/80"
                    >
                      {feature.linkLabel ?? "Open feature"}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                  ) : null}
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {steps?.length ? (
          <section className="border-y border-border bg-secondary/45 py-16 sm:py-24">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mx-auto max-w-3xl text-center">
                <h2 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
                  How it works in QINIX
                </h2>
                <p className="mt-4 text-muted-foreground">
                  The workflow uses the same operational modules available inside the QINIX dashboard.
                </p>
              </div>
              <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
                {steps.map((step, index) => (
                  <div key={step.title} className="rounded-2xl border border-border bg-background p-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
                        {index + 1}
                      </span>
                      <h3 className="font-display font-semibold text-foreground">{step.title}</h3>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="py-16 sm:py-24">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-accent/20 bg-primary px-6 py-10 text-primary-foreground sm:px-10 lg:flex lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-sm font-semibold text-accent">
                  <CheckCircle2 className="h-4 w-4" />
                  Included in the QINIX workflow
                </div>
                <h2 className="mt-3 font-display text-3xl font-bold">Use the real feature, not a duplicated demo page.</h2>
                <p className="mt-3 text-sm leading-relaxed text-primary-foreground/70">
                  {note ?? "Sign in to access the operational workspace, or request a demo to review the workflow with your team."}
                </p>
              </div>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:pl-8">
                <Button variant="accent" asChild>
                  <Link to={primaryCta.href}>{primaryCta.label}</Link>
                </Button>
                <Button variant="outline" className="border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" asChild>
                  <Link to={secondaryCta.href}>{secondaryCta.label}</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default MarketingDetailPage;
