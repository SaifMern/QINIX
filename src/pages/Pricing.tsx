import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Sparkles, Zap, Building2, Crown, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { plans, topUps } from "@/constants/pricing";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import ContactSalesDialog from "@/components/dashboard/billing/ContactSalesDialog";
import SEO from "@/components/SEO";

const planIcons: Record<string, React.ReactNode> = {
  starter: <Users className="w-5 h-5" />,
  pro: <Zap className="w-5 h-5" />,
  business: <Building2 className="w-5 h-5" />,
  enterprise: <Crown className="w-5 h-5" />,
};

const Pricing = () => {
  const [annual, setAnnual] = useState(false);
  const [salesOpen, setSalesOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Pricing – QINIX Compliance Review Workflow for iGaming"
        description="Pricing for QINIX's compliance review workflow. Plans for iGaming operators, affiliates and agencies. Save 70+ hours per month."
        canonical="/pricing"
      />
      <Navbar />

      {/* Hero */}
      <section className="pt-32 pb-12">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-4"
          >
            iGaming Compliance Pricing
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-muted-foreground mb-8"
          >
            Choose the plan that fits your compliance team. All plans include manual approval workflows.
          </motion.p>

          {/* Annual toggle */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-3 bg-secondary rounded-full px-5 py-2.5"
          >
            <span className={`text-sm font-medium ${!annual ? "text-foreground" : "text-muted-foreground"}`}>
              Monthly
            </span>
            <Switch checked={annual} onCheckedChange={setAnnual} />
            <span className={`text-sm font-medium ${annual ? "text-foreground" : "text-muted-foreground"}`}>
              Annual
            </span>
            {annual && (
              <Badge variant="secondary" className="bg-accent/10 text-accent border-accent/20 text-xs">
                Save 20%
              </Badge>
            )}
          </motion.div>
        </div>
      </section>

      {/* Plan Cards */}
      <section className="pb-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {plans.map((plan, index) => {
              const isPopular = plan.popular;
              const displayPrice = plan.priceValue
                ? annual
                  ? `$${Math.round(plan.priceValue * 0.8)}`
                  : plan.price
                : plan.price;

              return (
                <motion.div
                  key={plan.slug}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + index * 0.08 }}
                  className="relative"
                >
                  {isPopular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-10">
                      <span className="inline-flex items-center gap-1 px-4 py-1 rounded-full bg-accent text-accent-foreground text-xs font-semibold shadow-md">
                        <Sparkles className="w-3 h-3" />
                        Most Popular
                      </span>
                    </div>
                  )}

                  <Card
                    className={`h-full flex flex-col ${
                      isPopular
                        ? "border-accent ring-2 ring-accent/20 shadow-lg shadow-accent/10"
                        : "border-border"
                    }`}
                  >
                    <CardContent className="flex flex-col h-full pt-6 pb-6 px-6">
                      {/* Header */}
                      <div className="mb-5">
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`p-1.5 rounded-md ${isPopular ? "bg-accent/10 text-accent" : "bg-secondary text-muted-foreground"}`}>
                            {planIcons[plan.slug]}
                          </div>
                          <h3 className="font-display text-lg font-bold text-foreground">
                            {plan.name}
                          </h3>
                        </div>
                        <p className="text-sm text-muted-foreground">{plan.description}</p>
                      </div>

                      {/* Price */}
                      <div className="mb-6">
                        <span className="font-display text-4xl font-bold text-foreground">
                          {displayPrice}
                        </span>
                        {plan.period && (
                          <span className="text-muted-foreground text-sm ml-1">
                            {annual ? "/month billed annually" : plan.period}
                          </span>
                        )}
                      </div>

                      {/* CTA */}
                      {plan.slug === "enterprise" ? (
                        <Button
                          variant="outline"
                          className="w-full mb-6"
                          onClick={() => setSalesOpen(true)}
                        >
                          {plan.cta}
                        </Button>
                      ) : (
                        <Button
                          variant={isPopular ? "accent" : "outline"}
                          className="w-full mb-6"
                          asChild
                        >
                          <Link to="/auth">{plan.cta}</Link>
                        </Button>
                      )}

                      {/* Features */}
                      <ul className="space-y-2.5 flex-1">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                            <span className="text-sm text-muted-foreground">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Top-ups / Add-ons */}
      <section className="pb-24 bg-secondary/30">
        <div className="container mx-auto px-4 pt-16">
          <div className="text-center mb-10">
            <h2 className="font-display text-2xl font-bold text-foreground mb-2">
              Need more? Add top-ups anytime.
            </h2>
            <p className="text-muted-foreground">
              One-time add-ons applied to your current billing period.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {topUps.map((addon, i) => (
              <motion.div
                key={addon.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="h-full">
                  <CardContent className="p-5 flex flex-col items-start gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {addon.type === "ai_generations" ? "AI Generations" : "Monitored Pages"}
                    </Badge>
                    <p className="font-display font-bold text-foreground">{addon.label}</p>
                    <p className="text-2xl font-bold text-foreground">{addon.price}</p>
                    <p className="text-xs text-muted-foreground">{addon.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ-like footer note */}
      <section className="py-16">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <p className="text-muted-foreground text-sm">
            All plans require manual approval before any content is exported or deployed.
            Enterprise plans include onboarding, SLA, and optional SSO/SAML.{" "}
            <button
              onClick={() => setSalesOpen(true)}
              className="text-accent hover:underline font-medium"
            >
              Contact us
            </button>{" "}
            for custom requirements.
          </p>
        </div>
      </section>

      <Footer />

      <ContactSalesDialog open={salesOpen} onOpenChange={setSalesOpen} />
    </div>
  );
};

export default Pricing;
